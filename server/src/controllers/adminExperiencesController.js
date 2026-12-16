import pool from "../config/db.js";

const EXPERIENCE_FIELDS = [
  "company",
  "job_title",
  "employment_type",
  "location",
  "description",
  "start_date",
  "end_date",
  "is_current",
  "sort_order",
];

const EXPERIENCE_COLUMNS = `
  id, company, job_title, employment_type, location, description,
  start_date, end_date, is_current, sort_order
`;

const EMPLOYMENT_TYPES = new Set([
  "Internship",
  "Full-time",
  "Part-time",
  "Contract",
  "Volunteer",
  "Other",
]);

const respond = (res, status, data, message) =>
  res.status(status).json({ success: status < 400, data, message });

const isValidDate = (value) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith("0000")
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const normalizeDate = (value, field) => {
  if (value === undefined || value === null || value === "") {
    return { value: null };
  }
  if (!isValidDate(value)) {
    return { error: `${field} must be a valid date in YYYY-MM-DD format.` };
  }
  return { value };
};

const validateExperience = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Experience data must be a JSON object." };
  }
  if (Object.keys(body).some((field) => !EXPERIENCE_FIELDS.includes(field))) {
    return { error: "Experience data contains unsupported fields." };
  }

  const experience = {};
  for (const [field, label, maxLength] of [
    ["company", "Company", 300],
    ["job_title", "Job title", 300],
  ]) {
    if (typeof body[field] !== "string" || !body[field].trim()) {
      return { error: `${label} is required.` };
    }
    const value = body[field].trim();
    if (value.length > maxLength) {
      return { error: `${label} exceeds the maximum length of ${maxLength} characters.` };
    }
    experience[field] = value;
  }

  for (const [field, maxLength] of [
    ["employment_type", 100],
    ["location", 300],
    ["description", 10000],
  ]) {
    const value = body[field];
    if (value == null || value === "") {
      experience[field] = null;
      continue;
    }
    if (typeof value !== "string") {
      return { error: `${field} must be a string.` };
    }
    const normalized = value.trim();
    if (normalized.length > maxLength) {
      return { error: `${field} exceeds the maximum length of ${maxLength} characters.` };
    }
    if (!normalized) {
      experience[field] = null;
      continue;
    }
    if (field === "employment_type" && !EMPLOYMENT_TYPES.has(normalized)) {
      return { error: "Employment type is invalid." };
    }
    experience[field] = normalized;
  }

  const startDate = normalizeDate(body.start_date, "Start date");
  if (startDate.error || !startDate.value) {
    return { error: startDate.error || "Start date is required." };
  }
  const endDate = normalizeDate(body.end_date, "End date");
  if (endDate.error) {
    return { error: endDate.error };
  }
  experience.start_date = startDate.value;
  experience.end_date = endDate.value;

  if (body.is_current !== undefined && typeof body.is_current !== "boolean") {
    return { error: "Currently working must be true or false." };
  }
  experience.is_current = body.is_current ?? false;
  if (experience.is_current && experience.end_date) {
    return { error: "End date must be empty while currently working." };
  }
  if (experience.end_date && experience.end_date < experience.start_date) {
    return { error: "End date cannot be earlier than start date." };
  }

  if (
    body.sort_order !== undefined &&
    (!Number.isInteger(body.sort_order) ||
      body.sort_order < 0 ||
      body.sort_order > 2147483647)
  ) {
    return { error: "Sort order must be a non-negative integer." };
  }
  experience.sort_order = body.sort_order ?? 0;

  return { experience };
};

const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

const profileIdQuery = `
  SELECT id
  FROM public.profiles
  ORDER BY created_at ASC, id ASC
  LIMIT 1
`;

export const getAdminExperiences = async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT ${EXPERIENCE_COLUMNS}
    FROM public.experiences
    WHERE profile_id = (${profileIdQuery})
    ORDER BY sort_order ASC, start_date DESC, id ASC
  `);
  return respond(res, 200, rows, "Experience records loaded.");
};

export const createExperience = async (req, res) => {
  const result = validateExperience(req.body);
  if (result.error) {
    return respond(res, 400, null, result.error);
  }

  const values = EXPERIENCE_FIELDS.map((field) => result.experience[field]);
  const { rows } = await pool.query(
    `INSERT INTO public.experiences (profile_id, ${EXPERIENCE_FIELDS.join(", ")})
     SELECT profile.id, ${values.map((_, index) => `$${index + 1}`).join(", ")}
     FROM (${profileIdQuery}) AS profile
     RETURNING ${EXPERIENCE_COLUMNS}`,
    values,
  );
  if (!rows[0]) {
    return respond(res, 409, null, "Create a portfolio profile before adding experience.");
  }
  return respond(res, 201, rows[0], "Experience record created.");
};

export const updateExperience = async (req, res) => {
  if (!isUuid(req.params.id)) {
    return respond(res, 400, null, "Experience record ID is invalid.");
  }

  const result = validateExperience(req.body);
  if (result.error) {
    return respond(res, 400, null, result.error);
  }

  const values = EXPERIENCE_FIELDS.map((field) => result.experience[field]);
  const { rows } = await pool.query(
    `UPDATE public.experiences
     SET ${EXPERIENCE_FIELDS.map((field, index) => `${field} = $${index + 1}`).join(", ")}
     WHERE id = $${values.length + 1}
       AND profile_id = (${profileIdQuery})
     RETURNING ${EXPERIENCE_COLUMNS}`,
    [...values, req.params.id],
  );
  if (!rows[0]) {
    return respond(res, 404, null, "Experience record not found.");
  }
  return respond(res, 200, rows[0], "Experience record updated.");
};

export const deleteExperience = async (req, res) => {
  if (!isUuid(req.params.id)) {
    return respond(res, 400, null, "Experience record ID is invalid.");
  }

  const { rows } = await pool.query(
    `DELETE FROM public.experiences
     WHERE id = $1
       AND profile_id = (${profileIdQuery})
     RETURNING id`,
    [req.params.id],
  );
  if (!rows[0]) {
    return respond(res, 404, null, "Experience record not found.");
  }
  return respond(res, 200, rows[0], "Experience record deleted.");
};
