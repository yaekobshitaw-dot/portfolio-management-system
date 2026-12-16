import pool from "../config/db.js";

const EDUCATION_FIELDS = [
  "institution",
  "degree",
  "field_of_study",
  "start_date",
  "end_date",
  "is_current",
  "description",
  "sort_order",
];

const EDUCATION_COLUMNS = `
  id, institution, degree, field_of_study, start_date, end_date,
  is_current, description, sort_order
`;

const respond = (res, status, data, message) =>
  res.status(status).json({ success: status < 400, data, message });

const isValidDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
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

const validateEducation = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Education data must be a JSON object." };
  }

  if (Object.keys(body).some((field) => !EDUCATION_FIELDS.includes(field))) {
    return { error: "Education data contains unsupported fields." };
  }

  if (typeof body.institution !== "string" || !body.institution.trim()) {
    return { error: "Institution is required." };
  }
  if (body.institution.trim().length > 300) {
    return { error: "Institution exceeds the maximum length of 300 characters." };
  }

  const education = { institution: body.institution.trim() };
  for (const [field, maxLength] of [
    ["degree", 300],
    ["field_of_study", 300],
    ["description", 10000],
  ]) {
    const value = body[field];
    if (value == null || value === "") {
      education[field] = null;
      continue;
    }
    if (typeof value !== "string") {
      return { error: `${field} must be a string.` };
    }
    const normalized = value.trim();
    if (normalized.length > maxLength) {
      return { error: `${field} exceeds the maximum length of ${maxLength} characters.` };
    }
    education[field] = normalized || null;
  }

  const startDate = normalizeDate(body.start_date, "Start date");
  if (startDate.error) {
    return { error: startDate.error };
  }
  const endDate = normalizeDate(body.end_date, "End date");
  if (endDate.error) {
    return { error: endDate.error };
  }
  education.start_date = startDate.value;
  education.end_date = endDate.value;

  if (body.is_current !== undefined && typeof body.is_current !== "boolean") {
    return { error: "Currently studying must be true or false." };
  }
  education.is_current = body.is_current ?? false;
  if (education.is_current && education.end_date) {
    return { error: "End date must be empty while currently studying." };
  }
  if (
    education.start_date &&
    education.end_date &&
    education.end_date < education.start_date
  ) {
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
  education.sort_order = body.sort_order ?? 0;

  return { education };
};

const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

const reportDatabaseError = (error, operation) => {
  const code = typeof error?.code === "string" ? error.code : "UNKNOWN";
  console.error(`[admin education] ${operation} failed (code: ${code})`);
};

const profileIdQuery = `
  SELECT id
  FROM public.profiles
  ORDER BY created_at ASC, id ASC
  LIMIT 1
`;

export const getAdminEducation = async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT ${EDUCATION_COLUMNS}
      FROM public.education
      WHERE profile_id = (${profileIdQuery})
      ORDER BY sort_order ASC, start_date DESC NULLS LAST, id ASC
    `);
    return respond(res, 200, rows, "Education records loaded.");
  } catch (error) {
    reportDatabaseError(error, "list");
    return respond(res, 500, null, "Unable to load education records.");
  }
};

export const createEducation = async (req, res) => {
  const result = validateEducation(req.body);
  if (result.error) {
    return respond(res, 400, null, result.error);
  }

  const education = result.education;
  const values = EDUCATION_FIELDS.map((field) => education[field]);
  try {
    const { rows } = await pool.query(
      `INSERT INTO public.education (profile_id, ${EDUCATION_FIELDS.join(", ")})
       SELECT profile.id, ${values.map((_, index) => `$${index + 1}`).join(", ")}
       FROM (${profileIdQuery}) AS profile
       RETURNING ${EDUCATION_COLUMNS}`,
      values,
    );
    if (!rows[0]) {
      return respond(res, 409, null, "Create a portfolio profile before adding education.");
    }
    return respond(res, 201, rows[0], "Education record created.");
  } catch (error) {
    reportDatabaseError(error, "create");
    return respond(res, 500, null, "Unable to create the education record.");
  }
};

export const updateEducation = async (req, res) => {
  if (!isUuid(req.params.id)) {
    return respond(res, 400, null, "Education record ID is invalid.");
  }

  const result = validateEducation(req.body);
  if (result.error) {
    return respond(res, 400, null, result.error);
  }

  const values = EDUCATION_FIELDS.map((field) => result.education[field]);
  try {
    const { rows } = await pool.query(
      `UPDATE public.education
       SET ${EDUCATION_FIELDS.map((field, index) => `${field} = $${index + 1}`).join(", ")}
       WHERE id = $${values.length + 1}
         AND profile_id = (${profileIdQuery})
       RETURNING ${EDUCATION_COLUMNS}`,
      [...values, req.params.id],
    );
    if (!rows[0]) {
      return respond(res, 404, null, "Education record not found.");
    }
    return respond(res, 200, rows[0], "Education record updated.");
  } catch (error) {
    reportDatabaseError(error, "update");
    return respond(res, 500, null, "Unable to update the education record.");
  }
};

export const deleteEducation = async (req, res) => {
  if (!isUuid(req.params.id)) {
    return respond(res, 400, null, "Education record ID is invalid.");
  }

  try {
    const { rows } = await pool.query(
      `DELETE FROM public.education
       WHERE id = $1
         AND profile_id = (${profileIdQuery})
       RETURNING id`,
      [req.params.id],
    );
    if (!rows[0]) {
      return respond(res, 404, null, "Education record not found.");
    }
    return respond(res, 200, rows[0], "Education record deleted.");
  } catch (error) {
    reportDatabaseError(error, "delete");
    return respond(res, 500, null, "Unable to delete the education record.");
  }
};
