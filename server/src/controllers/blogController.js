import { randomUUID } from "node:crypto";
import pool from "../config/db.js";

const BLOG_IMAGE_BUCKET = "portfolio-files";
const BLOG_IMAGE_TYPES = new Map([
  ["image/jpeg", { extension: "jpg", isValid: (file) =>
    file.length >= 3 && file[0] === 0xff && file[1] === 0xd8 && file[2] === 0xff }],
  ["image/png", { extension: "png", isValid: (file) =>
    file.length >= 8 &&
    file.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) }],
  ["image/webp", { extension: "webp", isValid: (file) =>
    file.length >= 12 &&
    file.toString("ascii", 0, 4) === "RIFF" &&
    file.toString("ascii", 8, 12) === "WEBP" }],
]);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const PAGE_SIZE = 12;
const BLOG_FIELDS = [
  "title",
  "slug",
  "description",
  "content",
  "category",
  "tags",
  "image_url",
  "status",
  "published_at",
];
const BLOG_COLUMNS = `
  id, title, slug, description, content, category, tags, image_url,
  status, published_at, created_at, updated_at
`;
const BLOG_STATUSES = new Set(["draft", "published"]);

const respond = (res, status, data, message, meta) =>
  res.status(status).json({
    success: status < 400,
    data,
    message,
    ...(meta ? { meta } : {}),
  });

const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

const parsePage = (value) => {
  if (value === undefined) return 1;
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return null;
  const page = Number(value);
  return Number.isSafeInteger(page) &&
    page <= Math.floor(Number.MAX_SAFE_INTEGER / PAGE_SIZE)
    ? page
    : null;
};

const normalizeImageUrl = (value) => {
  if (value == null || value === "") return { value: null };
  if (typeof value !== "string" || value.trim().length > 2048) {
    return { error: "Featured image URL must be a URL of at most 2048 characters." };
  }
  try {
    const url = new URL(value.trim());
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
      return { error: "Featured image URL must use HTTP or HTTPS without credentials." };
    }
    return { value: url.toString() };
  } catch {
    return { error: "Featured image URL must be a valid HTTP or HTTPS URL." };
  }
};

export const validateBlogPost = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Post data must be a JSON object." };
  }
  if (Object.keys(body).some((field) => !BLOG_FIELDS.includes(field))) {
    return { error: "Post data contains unsupported fields." };
  }

  const post = {};
  for (const [field, maxLength] of [
    ["title", 200],
    ["slug", 200],
    ["description", 500],
    ["content", 100000],
    ["category", 100],
  ]) {
    const value = body[field];
    if (typeof value !== "string" || !value.trim()) {
      return { error: `${field} is required.` };
    }
    const normalized = value.trim();
    if (normalized.length > maxLength) {
      return { error: `${field} must be ${maxLength} characters or fewer.` };
    }
    post[field] = normalized;
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)) {
    return { error: "Slug must contain lowercase letters, numbers, and single hyphens only." };
  }
  if (!BLOG_STATUSES.has(body.status)) {
    return { error: "Status must be draft or published." };
  }
  post.status = body.status;

  if (!Array.isArray(body.tags) || body.tags.length > 20) {
    return { error: "Tags must be a list of no more than 20 items." };
  }
  post.tags = [];
  for (const tag of body.tags) {
    if (typeof tag !== "string" || !tag.trim() || tag.trim().length > 50) {
      return { error: "Each tag must be a non-empty string of at most 50 characters." };
    }
    const normalized = tag.trim();
    if (!post.tags.includes(normalized)) post.tags.push(normalized);
  }

  const image = normalizeImageUrl(body.image_url);
  if (image.error) return { error: image.error };
  post.image_url = image.value;

  if (body.published_at == null || body.published_at === "") {
    post.published_at = null;
  } else if (
    typeof body.published_at !== "string" ||
    body.published_at.length > 50 ||
    !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(body.published_at) ||
    Number.isNaN(Date.parse(body.published_at)) ||
    new Date(`${body.published_at.slice(0, 10)}T00:00:00.000Z`).toISOString().slice(0, 10) !==
      body.published_at.slice(0, 10)
  ) {
    return { error: "Publication date must be a valid date and time." };
  } else {
    post.published_at = new Date(body.published_at).toISOString();
  }

  if (post.status === "published" && !post.published_at) {
    post.published_at = new Date().toISOString();
  }
  if (post.status === "draft") {
    post.published_at = null;
  }

  return { post };
};

export const createBlogHandlers = (db) => {
  const listAdminPosts = async (req, res) => {
    const status = req.query.status === undefined ? "all" : req.query.status;
    const searchValue = req.query.search === undefined ? "" : req.query.search;
    if (typeof status !== "string" || (status !== "all" && !BLOG_STATUSES.has(status))) {
      return respond(res, 400, null, "Status must be all, draft, or published.");
    }
    if (typeof searchValue !== "string" || searchValue.trim().length > 200) {
      return respond(res, 400, null, "Search must be a string of at most 200 characters.");
    }
    const search = searchValue.trim();
    const { rows } = await db.query(
      `SELECT ${BLOG_COLUMNS}
       FROM public.blog_posts
       WHERE ($1 = 'all' OR status = $1)
         AND ($2::text IS NULL
           OR title ILIKE $2
           OR description ILIKE $2
           OR category ILIKE $2)
       ORDER BY COALESCE(published_at, created_at) DESC, id DESC`,
      [status, search ? `%${search}%` : null],
    );
    return respond(res, 200, rows, "Blog posts loaded.");
  };

  const createPost = async (req, res) => {
    const result = validateBlogPost(req.body);
    if (result.error) return respond(res, 400, null, result.error);
    const post = result.post;
    try {
      const { rows } = await db.query(
        `INSERT INTO public.blog_posts
           (title, slug, description, content, category, tags, image_url, status, published_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING ${BLOG_COLUMNS}`,
        BLOG_FIELDS.map((field) => post[field]),
      );
      return respond(res, 201, rows[0], "Blog post created.");
    } catch (error) {
      if (error?.code === "23505") {
        return respond(res, 409, null, "A blog post with this slug already exists.");
      }
      throw error;
    }
  };

  const updatePost = async (req, res) => {
    if (!isUuid(req.params.id)) return respond(res, 400, null, "Post ID is invalid.");
    const result = validateBlogPost(req.body);
    if (result.error) return respond(res, 400, null, result.error);
    const values = BLOG_FIELDS.map((field) => result.post[field]);
    try {
      const { rows } = await db.query(
        `UPDATE public.blog_posts
         SET ${BLOG_FIELDS.map((field, index) => `${field} = $${index + 1}`).join(", ")}
         WHERE id = $${values.length + 1}
         RETURNING ${BLOG_COLUMNS}`,
        [...values, req.params.id],
      );
      if (!rows[0]) return respond(res, 404, null, "Blog post not found.");
      return respond(res, 200, rows[0], "Blog post updated.");
    } catch (error) {
      if (error?.code === "23505") {
        return respond(res, 409, null, "A blog post with this slug already exists.");
      }
      throw error;
    }
  };

  const updatePostStatus = async (req, res) => {
    if (!isUuid(req.params.id)) return respond(res, 400, null, "Post ID is invalid.");
    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body) ||
      Object.keys(req.body).some((field) => field !== "status")
    ) {
      return respond(res, 400, null, "Status update must contain only the status field.");
    }
    const status = req.body?.status;
    if (!BLOG_STATUSES.has(status)) {
      return respond(res, 400, null, "Status must be draft or published.");
    }
    const { rows } = await db.query(
      `UPDATE public.blog_posts
       SET status = $1,
           published_at = CASE
             WHEN $1 = 'published' THEN COALESCE(published_at, NOW())
             ELSE NULL
           END
       WHERE id = $2
       RETURNING ${BLOG_COLUMNS}`,
      [status, req.params.id],
    );
    if (!rows[0]) return respond(res, 404, null, "Blog post not found.");
    return respond(res, 200, rows[0], `Blog post ${status === "published" ? "published" : "unpublished"}.`);
  };

  const deletePost = async (req, res) => {
    if (!isUuid(req.params.id)) return respond(res, 400, null, "Post ID is invalid.");
    const { rows } = await db.query(
      "DELETE FROM public.blog_posts WHERE id = $1 RETURNING id",
      [req.params.id],
    );
    if (!rows[0]) return respond(res, 404, null, "Blog post not found.");
    return respond(res, 200, rows[0], "Blog post deleted.");
  };

  const listPublishedPosts = async (req, res) => {
    const page = parsePage(req.query.page);
    const searchValue = req.query.search === undefined ? "" : req.query.search;
    const categoryValue = req.query.category === undefined ? "" : req.query.category;
    if (page === null) return respond(res, 400, null, "Page must be a positive integer.");
    if (typeof searchValue !== "string" || searchValue.trim().length > 200) {
      return respond(res, 400, null, "Search must be a string of at most 200 characters.");
    }
    if (typeof categoryValue !== "string" || categoryValue.trim().length > 100) {
      return respond(res, 400, null, "Category must be a string of at most 100 characters.");
    }
    const search = searchValue.trim();
    const category = categoryValue.trim();
    const values = [
      search ? `%${search}%` : null,
      category || null,
    ];
    const where = `status = 'published'
      AND ($1::text IS NULL OR title ILIKE $1 OR description ILIKE $1 OR content ILIKE $1)
      AND ($2::text IS NULL OR category = $2)`;
    const { rows: countRows } = await db.query(
      `SELECT COUNT(*) AS total FROM public.blog_posts WHERE ${where}`,
      values,
    );
    const { rows } = await db.query(
      `SELECT id, title, slug, description, category, tags, image_url, published_at
       FROM public.blog_posts
       WHERE ${where}
       ORDER BY published_at DESC, id DESC
       LIMIT $3 OFFSET $4`,
      [...values, PAGE_SIZE, (page - 1) * PAGE_SIZE],
    );
    const total = Number(countRows[0].total);
    return respond(res, 200, rows, "Blog posts loaded.", {
      page,
      pageSize: PAGE_SIZE,
      total,
      totalPages: Math.ceil(total / PAGE_SIZE),
    });
  };

  const listPublishedCategories = async (_req, res) => {
    const { rows } = await db.query(
      `SELECT DISTINCT category
       FROM public.blog_posts
       WHERE status = 'published'
       ORDER BY category ASC`,
    );
    return respond(res, 200, rows.map((row) => row.category), "Blog categories loaded.");
  };

  const getPublishedPost = async (req, res) => {
    if (typeof req.params.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(req.params.slug)) {
      return respond(res, 404, null, "Blog post not found.");
    }
    const { rows } = await db.query(
      `SELECT id, title, slug, description, content, category, tags, image_url, published_at
       FROM public.blog_posts
       WHERE slug = $1 AND status = 'published'
       LIMIT 1`,
      [req.params.slug],
    );
    if (!rows[0]) return respond(res, 404, null, "Blog post not found.");
    return respond(res, 200, rows[0], "Blog post loaded.");
  };

  const uploadBlogImage = async (req, res) => {
    const contentType = (req.get("content-type") || "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    const imageType = BLOG_IMAGE_TYPES.get(contentType);
    const image = req.body;

    if (!imageType || !Buffer.isBuffer(image)) {
      return respond(res, 400, null, "Upload a JPG, PNG, or WebP image.");
    }
    if (image.length === 0 || image.length > MAX_IMAGE_SIZE) {
      return respond(res, 400, null, "Image size must be greater than 0 and no more than 5 MB.");
    }
    if (!imageType.isValid(image)) {
      return respond(res, 400, null, "The uploaded file is not a valid image of the selected type.");
    }

    const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceRoleKey) {
      return respond(res, 503, null, "Blog image storage is not configured.");
    }

    let baseUrl;
    try {
      baseUrl = new URL(supabaseUrl);
      if (baseUrl.protocol !== "https:") {
        return respond(res, 503, null, "Blog image storage must use HTTPS.");
      }
    } catch {
      return respond(res, 503, null, "Blog image storage is not configured correctly.");
    }

    const objectPath = `blogs/${randomUUID()}.${imageType.extension}`;
    const encodedPath = objectPath.split("/").map(encodeURIComponent).join("/");
    let storageResponse;
    try {
      storageResponse = await fetch(
        `${baseUrl.origin}/storage/v1/object/${BLOG_IMAGE_BUCKET}/${encodedPath}`,
        {
          method: "POST",
          redirect: "error",
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
            "Content-Type": contentType,
            "Cache-Control": "max-age=3600",
            "x-upsert": "false",
          },
          body: image,
        },
      );
    } catch {
      console.error("[storage] Blog image upload request failed.");
      return respond(res, 502, null, "Unable to upload the blog image.");
    }

    if (!storageResponse.ok) {
      console.error(`[storage] Blog image upload failed (HTTP ${storageResponse.status}).`);
      return respond(res, 502, null, "Unable to upload the blog image.");
    }

    return respond(
      res,
      201,
      {
        image_url: `${baseUrl.origin}/storage/v1/object/public/${BLOG_IMAGE_BUCKET}/${encodedPath}`,
        path: objectPath,
      },
      "Blog image uploaded.",
    );
  };

  return {
    listAdminPosts,
    createPost,
    updatePost,
    updatePostStatus,
    deletePost,
    listPublishedPosts,
    listPublishedCategories,
    getPublishedPost,
    uploadBlogImage,
  };
};

const handlers = createBlogHandlers(pool);

export const {
  listAdminPosts,
  createPost,
  updatePost,
  updatePostStatus,
  deletePost,
  listPublishedPosts,
  listPublishedCategories,
  getPublishedPost,
  uploadBlogImage,
} = handlers;
