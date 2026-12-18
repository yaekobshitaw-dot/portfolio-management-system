import pool from "../config/db.js";

const PROFILE_FIELDS = [
  "full_name",
  "headline",
  "bio",
  "email",
  "phone",
  "location",
  "avatar_url",
  "resume_url",
  "website_url",
  "linkedin_url",
  "github_url",
];

const FIELD_LIMITS = {
  full_name: 200,
  headline: 200,
  bio: 10000,
  email: 254,
  phone: 50,
  location: 200,
  avatar_url: 2048,
  resume_url: 2048,
  website_url: 2048,
  linkedin_url: 2048,
  github_url: 2048,
};

const URL_FIELDS = new Set([
  "avatar_url",
  "resume_url",
  "website_url",
  "linkedin_url",
  "github_url",
]);

const PROFILE_LOCK_ID = 739128401;

const invalidProfile = (res, message) =>
  res.status(400).json({
    success: false,
    error: { message },
  });

const validateProfile = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Profile data must be a JSON object." };
  }

  const unknownFields = Object.keys(body).filter(
    (field) => !PROFILE_FIELDS.includes(field),
  );
  if (unknownFields.length > 0) {
    return { error: "Profile data contains unsupported fields." };
  }

  const profile = {};
  for (const field of PROFILE_FIELDS) {
    const value = body[field];
    if (field === "full_name" && (typeof value !== "string" || !value.trim())) {
      return { error: "Full name is required." };
    }

    if (value == null && field !== "full_name") {
      profile[field] = null;
      continue;
    }
    if (typeof value !== "string") {
      return { error: `${field} must be a string.` };
    }

    const normalizedValue = value.trim();
    if (normalizedValue.length > FIELD_LIMITS[field]) {
      return { error: `${field} exceeds the maximum length.` };
    }

    if (
      field === "email" &&
      normalizedValue &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedValue)
    ) {
      return { error: "Email address is invalid." };
    }

    if (URL_FIELDS.has(field) && normalizedValue) {
      let parsedUrl;
      try {
        parsedUrl = new URL(normalizedValue);
      } catch {
        return { error: `${field} must be a valid HTTP or HTTPS URL.` };
      }

      if (
        !["http:", "https:"].includes(parsedUrl.protocol) ||
        !parsedUrl.hostname ||
        parsedUrl.username ||
        parsedUrl.password
      ) {
        return { error: `${field} must be a valid HTTP or HTTPS URL.` };
      }
    }

    profile[field] = normalizedValue || null;
  }

  return { profile };
};

const selectProfile = (queryable) =>
  queryable.query(`
    SELECT full_name, headline, bio, email, phone, location, avatar_url,
           resume_url, website_url, linkedin_url, github_url
    FROM public.profiles
    ORDER BY created_at ASC, id ASC
    LIMIT 1
  `);

export const getAdminProfile = async (_req, res) => {
  const { rows } = await selectProfile(pool);
  return res.json({ success: true, data: rows[0] ?? null });
};

export const updateAdminProfile = async (req, res) => {
  const result = validateProfile(req.body);
  if (result.error) {
    return invalidProfile(res, result.error);
  }

  const values = PROFILE_FIELDS.map((field) => result.profile[field]);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock($1)", [PROFILE_LOCK_ID]);

    const { rows } = await client.query(`
      SELECT id
      FROM public.profiles
      ORDER BY created_at ASC, id ASC
      LIMIT 1
      FOR UPDATE
    `);

    let profile;
    if (rows[0]) {
      const assignments = PROFILE_FIELDS.map(
        (field, index) => `${field} = $${index + 2}`,
      ).join(", ");
      const updateResult = await client.query(
        `UPDATE public.profiles
         SET ${assignments}
         WHERE id = $1
         RETURNING ${PROFILE_FIELDS.join(", ")}`,
        [rows[0].id, ...values],
      );
      profile = updateResult.rows[0];
    } else {
      const placeholders = PROFILE_FIELDS.map((_, index) => `$${index + 1}`).join(", ");
      const insertResult = await client.query(
        `INSERT INTO public.profiles (${PROFILE_FIELDS.join(", ")})
         VALUES (${placeholders})
         RETURNING ${PROFILE_FIELDS.join(", ")}`,
        values,
      );
      profile = insertResult.rows[0];
    }

    await client.query("COMMIT");
    return res.json({ success: true, data: profile });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
