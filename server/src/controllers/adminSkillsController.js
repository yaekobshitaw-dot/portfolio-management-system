import pool from "../config/db.js";

const SKILL_FIELDS = ["name", "category", "proficiency", "sort_order"];
const SKILL_COLUMNS = "id, name, category, proficiency, sort_order";

const respond = (res, status, data, message) =>
  res.status(status).json({ success: status < 400, data, message });

const validateSkill = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Skill data must be a JSON object." };
  }
  if (Object.keys(body).some((field) => !SKILL_FIELDS.includes(field))) {
    return { error: "Skill data contains unsupported fields." };
  }
  if (typeof body.name !== "string" || !body.name.trim()) {
    return { error: "Skill name is required." };
  }
  if (body.name.trim().length > 200) {
    return { error: "Skill name exceeds the maximum length of 200 characters." };
  }

  let category = null;
  if (body.category != null && body.category !== "") {
    if (typeof body.category !== "string") {
      return { error: "Category must be a string." };
    }
    category = body.category.trim() || null;
    if (category && category.length > 100) {
      return { error: "Category exceeds the maximum length of 100 characters." };
    }
  }

  let proficiency = null;
  if (body.proficiency != null && body.proficiency !== "") {
    if (
      !Number.isInteger(body.proficiency) ||
      body.proficiency < 0 ||
      body.proficiency > 100
    ) {
      return { error: "Proficiency must be an integer between 0 and 100." };
    }
    proficiency = body.proficiency;
  }

  const sortOrder = body.sort_order ?? 0;
  if (
    !Number.isInteger(sortOrder) ||
    sortOrder < 0 ||
    sortOrder > 2147483647
  ) {
    return { error: "Sort order must be a non-negative integer." };
  }

  return {
    skill: {
      name: body.name.trim(),
      category,
      proficiency,
      sort_order: sortOrder,
    },
  };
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

const reportDatabaseError = (error, operation) => {
  const code = typeof error?.code === "string" ? error.code : "UNKNOWN";
  console.error(`[admin skills] ${operation} failed (code: ${code})`);
  return code;
};

const handleDatabaseError = (res, error, operation) => {
  const code = reportDatabaseError(error, operation);
  if (code === "23505") {
    return respond(res, 409, null, "A skill with this name already exists.");
  }
  return respond(res, 500, null, `Unable to ${operation} skills.`);
};

export const getAdminSkills = async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT ${SKILL_COLUMNS}
      FROM public.skills
      WHERE profile_id = (${profileIdQuery})
      ORDER BY sort_order ASC, name ASC, id ASC
    `);
    return respond(res, 200, rows, "Skills loaded.");
  } catch (error) {
    return handleDatabaseError(res, error, "load");
  }
};

export const createSkill = async (req, res) => {
  const result = validateSkill(req.body);
  if (result.error) {
    return respond(res, 400, null, result.error);
  }

  const { name, category, proficiency, sort_order: sortOrder } = result.skill;
  try {
    const { rows } = await pool.query(
      `INSERT INTO public.skills (profile_id, name, category, proficiency, sort_order)
       SELECT profile.id, $1, $2, $3, $4
       FROM (${profileIdQuery}) AS profile
       RETURNING ${SKILL_COLUMNS}`,
      [name, category, proficiency, sortOrder],
    );
    if (!rows[0]) {
      return respond(res, 409, null, "Create a portfolio profile before adding skills.");
    }
    return respond(res, 201, rows[0], "Skill created.");
  } catch (error) {
    return handleDatabaseError(res, error, "create");
  }
};

export const updateSkill = async (req, res) => {
  if (!isUuid(req.params.id)) {
    return respond(res, 400, null, "Skill record ID is invalid.");
  }

  const result = validateSkill(req.body);
  if (result.error) {
    return respond(res, 400, null, result.error);
  }

  const { name, category, proficiency, sort_order: sortOrder } = result.skill;
  try {
    const { rows } = await pool.query(
      `UPDATE public.skills
       SET name = $1, category = $2, proficiency = $3, sort_order = $4
       WHERE id = $5
         AND profile_id = (${profileIdQuery})
       RETURNING ${SKILL_COLUMNS}`,
      [name, category, proficiency, sortOrder, req.params.id],
    );
    if (!rows[0]) {
      return respond(res, 404, null, "Skill not found.");
    }
    return respond(res, 200, rows[0], "Skill updated.");
  } catch (error) {
    return handleDatabaseError(res, error, "update");
  }
};

export const deleteSkill = async (req, res) => {
  if (!isUuid(req.params.id)) {
    return respond(res, 400, null, "Skill record ID is invalid.");
  }

  try {
    const { rows } = await pool.query(
      `DELETE FROM public.skills
       WHERE id = $1
         AND profile_id = (${profileIdQuery})
       RETURNING id`,
      [req.params.id],
    );
    if (!rows[0]) {
      return respond(res, 404, null, "Skill not found.");
    }
    return respond(res, 200, rows[0], "Skill deleted.");
  } catch (error) {
    return handleDatabaseError(res, error, "delete");
  }
};
