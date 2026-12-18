import { randomUUID } from "node:crypto";
import pool from "../config/db.js";

export const DEFAULT_SETTINGS = Object.freeze({
  website_name: "",
  website_title: "",
  website_description: "",
  logo_url: "",
  favicon_url: "",
  theme: "dark",
  primary_color: "#78ff61",
  seo_title: "",
  seo_description: "",
  meta_keywords: "",
  og_image_url: "",
  footer_text: "",
  copyright_text: "",
  footer_show_admin_link: true,
  maintenance_mode: false,
  maintenance_message: "We are making a few improvements. Please check back soon.",
  default_language: "en",
  timezone: "UTC",
  social_twitter_url: "",
  social_instagram_url: "",
  social_facebook_url: "",
  social_youtube_url: "",
});

const PUBLIC_SETTINGS_FIELDS = [
  "website_name",
  "website_title",
  "website_description",
  "logo_url",
  "favicon_url",
  "theme",
  "primary_color",
  "seo_title",
  "seo_description",
  "meta_keywords",
  "og_image_url",
  "footer_text",
  "copyright_text",
  "footer_show_admin_link",
  "maintenance_mode",
  "maintenance_message",
  "default_language",
  "timezone",
  "social_twitter_url",
  "social_instagram_url",
  "social_facebook_url",
  "social_youtube_url",
];

const STRING_LIMITS = {
  website_name: 120,
  website_title: 200,
  website_description: 500,
  logo_url: 2048,
  favicon_url: 2048,
  theme: 10,
  primary_color: 7,
  seo_title: 200,
  seo_description: 500,
  meta_keywords: 500,
  og_image_url: 2048,
  footer_text: 500,
  copyright_text: 300,
  maintenance_message: 500,
  default_language: 35,
  timezone: 100,
  social_twitter_url: 2048,
  social_instagram_url: 2048,
  social_facebook_url: 2048,
  social_youtube_url: 2048,
};

const URL_FIELDS = new Set([
  "logo_url",
  "favicon_url",
  "og_image_url",
  "social_twitter_url",
  "social_instagram_url",
  "social_facebook_url",
  "social_youtube_url",
]);

const ASSET_TYPES = new Map([
  ["image/jpeg", {
    extension: "jpg",
    valid: (image) => image.length >= 3 && image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff,
  }],
  ["image/png", {
    extension: "png",
    valid: (image) =>
      image.length >= 8 &&
      image.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  }],
  ["image/webp", {
    extension: "webp",
    valid: (image) =>
      image.length >= 12 &&
      image.toString("ascii", 0, 4) === "RIFF" &&
      image.toString("ascii", 8, 12) === "WEBP",
  }],
]);
const MAX_ASSET_SIZE = 5 * 1024 * 1024;

const invalidSettings = (res, message) =>
  res.status(400).json({ success: false, error: { message } });

const respond = (res, status, data, message) =>
  res.status(status).json({ success: status < 400, data, message });

const normalizeSettings = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Settings must be a JSON object." };
  }
  if (Object.keys(body).some((field) => !Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, field))) {
    return { error: "Settings contain unsupported fields." };
  }

  const settings = {};
  for (const [field, defaultValue] of Object.entries(DEFAULT_SETTINGS)) {
    const value = body[field];
    if (typeof defaultValue === "boolean") {
      if (typeof value !== "boolean") {
        return { error: `${field} must be true or false.` };
      }
      settings[field] = value;
      continue;
    }

    if (typeof value !== "string") {
      return { error: `${field} must be a string.` };
    }
    const normalized = value.trim();
    if (normalized.length > STRING_LIMITS[field]) {
      return { error: `${field} exceeds the maximum length.` };
    }
    if (URL_FIELDS.has(field) && normalized) {
      try {
        const url = new URL(normalized);
        if (
          !["http:", "https:"].includes(url.protocol) ||
          !url.hostname ||
          url.username ||
          url.password
        ) {
          return { error: `${field} must be a valid HTTP or HTTPS URL.` };
        }
      } catch {
        return { error: `${field} must be a valid HTTP or HTTPS URL.` };
      }
    }
    settings[field] = normalized;
  }

  if (!["light", "dark"].includes(settings.theme)) {
    return { error: "Theme must be light or dark." };
  }
  if (!/^#[0-9a-f]{6}$/i.test(settings.primary_color)) {
    return { error: "Primary color must be a six-digit hexadecimal color." };
  }
  if (!/^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(settings.default_language)) {
    return { error: "Default language must be a valid language code." };
  }
  try {
    new Intl.DateTimeFormat("en", { timeZone: settings.timezone });
  } catch {
    return { error: "Timezone must be a valid IANA timezone." };
  }

  return { settings };
};

export const validateSettings = normalizeSettings;

const readSettings = async () => {
  const { rows } = await pool.query(
    "SELECT settings FROM public.site_settings WHERE id = true LIMIT 1",
  );
  const stored = rows[0]?.settings ?? {};
  return Object.fromEntries(
    Object.keys(DEFAULT_SETTINGS).map((field) => {
      const value = stored[field];
      return [
        field,
        typeof DEFAULT_SETTINGS[field] === "boolean"
          ? typeof value === "boolean" ? value : DEFAULT_SETTINGS[field]
          : typeof value === "string" ? value : DEFAULT_SETTINGS[field],
      ];
    }),
  );
};

export const getPublicSettings = async (_req, res) => {
  const settings = await readSettings();
  const data = Object.fromEntries(
    PUBLIC_SETTINGS_FIELDS.map((field) => [field, settings[field]]),
  );
  res.set("Cache-Control", "no-store");
  return res.json({ success: true, data });
};

export const getAdminSettings = async (_req, res) => {
  res.set("Cache-Control", "no-store");
  return res.json({ success: true, data: await readSettings() });
};

export const updateAdminSettings = async (req, res) => {
  const result = normalizeSettings(req.body);
  if (result.error) {
    return invalidSettings(res, result.error);
  }

  const { rows } = await pool.query(
    `INSERT INTO public.site_settings (id, settings)
     VALUES (true, $1::jsonb)
     ON CONFLICT (id)
     DO UPDATE SET settings = EXCLUDED.settings, updated_at = now()
     RETURNING settings`,
    [JSON.stringify(result.settings)],
  );
  return res.json({
    success: true,
    data: { ...DEFAULT_SETTINGS, ...rows[0].settings },
    message: "Global settings saved.",
  });
};

export const uploadSettingsAsset = async (req, res) => {
  const contentType = (req.get("content-type") || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  const imageType = ASSET_TYPES.get(contentType);
  const image = req.body;
  const assetType = req.params.type;

  if (!["profile", "site"].includes(assetType)) {
    return invalidSettings(res, "Asset type must be profile or site.");
  }
  if (!imageType || !Buffer.isBuffer(image)) {
    return invalidSettings(res, "Upload a JPG, PNG, or WebP image.");
  }
  if (image.length === 0 || image.length > MAX_ASSET_SIZE) {
    return invalidSettings(res, "Image size must be greater than 0 and no more than 5 MB.");
  }
  if (!imageType.valid(image)) {
    return invalidSettings(res, "The uploaded file is not a valid image of the selected type.");
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return respond(res, 503, null, "Image storage is not configured.");
  }

  let baseUrl;
  try {
    baseUrl = new URL(supabaseUrl);
    if (baseUrl.protocol !== "https:") {
      return respond(res, 503, null, "Image storage must use HTTPS.");
    }
  } catch {
    return respond(res, 503, null, "Image storage is not configured correctly.");
  }

  const objectPath = `${assetType}/${randomUUID()}.${imageType.extension}`;
  const encodedPath = objectPath.split("/").map(encodeURIComponent).join("/");
  let storageResponse;
  try {
    storageResponse = await fetch(
      `${baseUrl.origin}/storage/v1/object/portfolio-files/${encodedPath}`,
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
    console.error("[storage] Settings asset upload request failed.");
    return respond(res, 502, null, "Unable to upload the image.");
  }

  if (!storageResponse.ok) {
    console.error(`[storage] Settings asset upload failed (HTTP ${storageResponse.status}).`);
    return respond(res, 502, null, "Unable to upload the image.");
  }

  return respond(
    res,
    201,
    {
      image_url: `${baseUrl.origin}/storage/v1/object/public/portfolio-files/${encodedPath}`,
    },
    "Image uploaded.",
  );
};
