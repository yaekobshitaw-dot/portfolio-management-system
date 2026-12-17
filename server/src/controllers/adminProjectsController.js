import { randomUUID } from "node:crypto";
import pool from "../config/db.js";

const PROJECT_IMAGE_BUCKET = "portfolio-files";
const PROJECT_IMAGE_TYPES = new Map([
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
const MAX_PROJECT_IMAGE_SIZE = 5 * 1024 * 1024;

const PROJECT_FIELDS = [
  "title",
  "slug",
  "summary",
  "description",
  "image_url",
  "project_url",
  "source_url",
  "technologies",
  "status",
  "started_on",
  "completed_on",
  "is_featured",
  "sort_order",
];

const PROJECT_COLUMNS = `
  id, title, slug, summary, description, image_url, project_url, source_url,
  technologies, status, started_on, completed_on, is_featured, sort_order
`;

const PROFILE_ID_QUERY = `
  SELECT id
  FROM public.profiles
  ORDER BY created_at ASC, id ASC
  LIMIT 1
`;

const PROJECT_STATUSES = new Set(["planned", "in_progress", "completed", "archived"]);

const respond = (res, status, data, message) =>
  res.status(status).json({ success: status < 400, data, message });

const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

const isValidDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const normalizeDate = (value, label) => {
  if (value == null || value === "") {
    return { value: null };
  }
  if (!isValidDate(value)) {
    return { error: `${label} must be a valid date in YYYY-MM-DD format.` };
  }
  return { value };
};

const normalizeUrl = (value, field) => {
  if (value == null || value === "") {
    return { value: null };
  }
  if (typeof value !== "string") {
    return { error: `${field} must be a URL.` };
  }
  const normalized = value.trim();
  if (normalized.length > 2048) {
    return { error: `${field} exceeds the maximum length of 2048 characters.` };
  }
  try {
    const url = new URL(normalized);
    if (!["http:", "https:"].includes(url.protocol)) {
      return { error: `${field} must use HTTP or HTTPS.` };
    }
  } catch {
    return { error: `${field} must be a valid URL.` };
  }
  return { value: normalized };
};

const validateProject = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Project data must be a JSON object." };
  }
  if (Object.keys(body).some((field) => !PROJECT_FIELDS.includes(field))) {
    return { error: "Project data contains unsupported fields." };
  }

  if (typeof body.title !== "string" || !body.title.trim()) {
    return { error: "Project title is required." };
  }
  const title = body.title.trim();
  if (title.length > 200) {
    return { error: "Project title exceeds the maximum length of 200 characters." };
  }

  if (
    typeof body.slug !== "string" ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug.trim()) ||
    body.slug.trim().length > 200
  ) {
    return {
      error: "Slug must contain lowercase letters, numbers, and single hyphens only.",
    };
  }

  const project = { title, slug: body.slug.trim() };
  for (const [field, maxLength] of [
    ["summary", 1000],
    ["description", 10000],
  ]) {
    const value = body[field];
    if (value == null || value === "") {
      project[field] = null;
      continue;
    }
    if (typeof value !== "string") {
      return { error: `${field} must be a string.` };
    }
    const normalized = value.trim();
    if (normalized.length > maxLength) {
      return { error: `${field} exceeds the maximum length of ${maxLength} characters.` };
    }
    project[field] = normalized || null;
  }

  for (const field of ["image_url", "project_url", "source_url"]) {
    const result = normalizeUrl(body[field], field.replaceAll("_", " "));
    if (result.error) {
      return { error: result.error };
    }
    project[field] = result.value;
  }

  if (!Array.isArray(body.technologies) || body.technologies.length > 50) {
    return { error: "Technologies must be a list of no more than 50 items." };
  }
  project.technologies = [];
  for (const technology of body.technologies) {
    if (typeof technology !== "string" || !technology.trim()) {
      return { error: "Each technology must be a non-empty string." };
    }
    const normalized = technology.trim();
    if (normalized.length > 100) {
      return { error: "Technology names must be 100 characters or fewer." };
    }
    project.technologies.push(normalized);
  }

  if (!PROJECT_STATUSES.has(body.status)) {
    return { error: "Status must be planned, in progress, completed, or archived." };
  }
  project.status = body.status;

  const startDate = normalizeDate(body.started_on, "Start date");
  if (startDate.error) {
    return { error: startDate.error };
  }
  const completedDate = normalizeDate(body.completed_on, "Completion date");
  if (completedDate.error) {
    return { error: completedDate.error };
  }
  project.started_on = startDate.value;
  project.completed_on = completedDate.value;
  if (
    project.started_on &&
    project.completed_on &&
    project.completed_on < project.started_on
  ) {
    return { error: "Completion date cannot be earlier than start date." };
  }

  if (body.is_featured !== undefined && typeof body.is_featured !== "boolean") {
    return { error: "Featured must be true or false." };
  }
  project.is_featured = body.is_featured ?? false;

  const sortOrder = body.sort_order ?? 0;
  if (
    !Number.isInteger(sortOrder) ||
    sortOrder < 0 ||
    sortOrder > 2147483647
  ) {
    return { error: "Sort order must be a non-negative integer." };
  }
  project.sort_order = sortOrder;

  return { project };
};

const handleUniqueViolation = (error, res) => {
  if (error?.code !== "23505") {
    throw error;
  }
  return respond(res, 409, null, "A project with this slug already exists.");
};

export const getAdminProjects = async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT ${PROJECT_COLUMNS}
    FROM public.projects
    WHERE profile_id = (${PROFILE_ID_QUERY})
    ORDER BY is_featured DESC, sort_order ASC, created_at DESC, id ASC
  `);
  return respond(res, 200, rows, "Projects loaded.");
};

export const uploadProjectImage = async (req, res) => {
  const contentType = (req.get("content-type") || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  const imageType = PROJECT_IMAGE_TYPES.get(contentType);
  const image = req.body;

  if (!imageType || !Buffer.isBuffer(image)) {
    return respond(res, 400, null, "Upload a JPG, PNG, or WebP image.");
  }
  if (image.length === 0 || image.length > MAX_PROJECT_IMAGE_SIZE) {
    return respond(res, 400, null, "Image size must be greater than 0 and no more than 5 MB.");
  }
  if (!imageType.isValid(image)) {
    return respond(res, 400, null, "The uploaded file is not a valid image of the selected type.");
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return respond(res, 503, null, "Project image storage is not configured.");
  }

  let baseUrl;
  try {
    baseUrl = new URL(supabaseUrl);
    if (baseUrl.protocol !== "https:") {
      return respond(res, 503, null, "Project image storage must use HTTPS.");
    }
  } catch {
    return respond(res, 503, null, "Project image storage is not configured correctly.");
  }

  const objectPath = `projects/${randomUUID()}.${imageType.extension}`;
  const encodedPath = objectPath.split("/").map(encodeURIComponent).join("/");
  let storageResponse;
  try {
    storageResponse = await fetch(
      `${baseUrl.origin}/storage/v1/object/${PROJECT_IMAGE_BUCKET}/${encodedPath}`,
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
    console.error("[storage] Project image upload request failed.");
    return respond(res, 502, null, "Unable to upload the project image.");
  }

  if (!storageResponse.ok) {
    console.error(`[storage] Project image upload failed (HTTP ${storageResponse.status}).`);
    return respond(res, 502, null, "Unable to upload the project image.");
  }

  return respond(
    res,
    201,
    {
      image_url: `${baseUrl.origin}/storage/v1/object/public/${PROJECT_IMAGE_BUCKET}/${encodedPath}`,
      path: objectPath,
    },
    "Project image uploaded.",
  );
};

export const createProject = async (req, res) => {
  const result = validateProject(req.body);
  if (result.error) {
    return respond(res, 400, null, result.error);
  }

  const values = PROJECT_FIELDS.map((field) => result.project[field]);
  try {
    const { rows } = await pool.query(
      `INSERT INTO public.projects (profile_id, ${PROJECT_FIELDS.join(", ")})
       SELECT profile.id, ${values.map((_, index) => `$${index + 1}`).join(", ")}
       FROM (${PROFILE_ID_QUERY}) AS profile
       RETURNING ${PROJECT_COLUMNS}`,
      values,
    );
    if (!rows[0]) {
      return respond(res, 409, null, "Create a portfolio profile before adding projects.");
    }
    return respond(res, 201, rows[0], "Project created.");
  } catch (error) {
    return handleUniqueViolation(error, res);
  }
};

export const updateProject = async (req, res) => {
  if (!isUuid(req.params.id)) {
    return respond(res, 400, null, "Project ID is invalid.");
  }
  const result = validateProject(req.body);
  if (result.error) {
    return respond(res, 400, null, result.error);
  }

  const values = PROJECT_FIELDS.map((field) => result.project[field]);
  try {
    const { rows } = await pool.query(
      `UPDATE public.projects
       SET ${PROJECT_FIELDS.map((field, index) => `${field} = $${index + 1}`).join(", ")}
       WHERE id = $${values.length + 1}
         AND profile_id = (${PROFILE_ID_QUERY})
       RETURNING ${PROJECT_COLUMNS}`,
      [...values, req.params.id],
    );
    if (!rows[0]) {
      return respond(res, 404, null, "Project not found.");
    }
    return respond(res, 200, rows[0], "Project updated.");
  } catch (error) {
    return handleUniqueViolation(error, res);
  }
};

export const deleteProject = async (req, res) => {
  if (!isUuid(req.params.id)) {
    return respond(res, 400, null, "Project ID is invalid.");
  }

  const { rows } = await pool.query(
    `DELETE FROM public.projects
     WHERE id = $1
       AND profile_id = (${PROFILE_ID_QUERY})
     RETURNING id`,
    [req.params.id],
  );
  if (!rows[0]) {
    return respond(res, 404, null, "Project not found.");
  }
  return respond(res, 200, rows[0], "Project deleted.");
};
