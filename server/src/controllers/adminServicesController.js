import pool from "../config/db.js";

const SERVICE_FIELDS = [
  "title",
  "description",
  "icon",
  "is_active",
  "sort_order",
];
const SERVICE_COLUMNS = `
  id, title, description, icon, is_active, sort_order, created_at, updated_at
`;
const SERVICE_ICONS = new Set([
  "Braces",
  "BriefcaseBusiness",
  "Code2",
  "Database",
  "Globe",
  "LayoutDashboard",
  "Lightbulb",
  "MonitorSmartphone",
  "Palette",
  "Server",
  "Smartphone",
  "Wrench",
  "Zap",
]);

const respond = (res, status, data, message) =>
  res.status(status).json({ success: status < 400, data, message });

const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

const profileIdQuery = `
  SELECT id
  FROM public.profiles
  ORDER BY created_at ASC, id ASC
  LIMIT 1
`;

const validateService = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Service data must be a JSON object." };
  }
  if (Object.keys(body).some((field) => !SERVICE_FIELDS.includes(field))) {
    return { error: "Service data contains unsupported fields." };
  }

  if (typeof body.title !== "string" || !body.title.trim()) {
    return { error: "Service title is required." };
  }
  const title = body.title.trim();
  if (title.length > 200) {
    return { error: "Service title exceeds the maximum length of 200 characters." };
  }

  let description = null;
  if (body.description != null && body.description !== "") {
    if (typeof body.description !== "string") {
      return { error: "Description must be a string." };
    }
    description = body.description.trim() || null;
    if (description && description.length > 10000) {
      return { error: "Description exceeds the maximum length of 10000 characters." };
    }
  }

  let icon = null;
  if (body.icon != null && body.icon !== "") {
    if (typeof body.icon !== "string" || !SERVICE_ICONS.has(body.icon)) {
      return { error: "Icon must be a supported lucide-react icon name." };
    }
    icon = body.icon;
  }

  if (body.is_active !== undefined && typeof body.is_active !== "boolean") {
    return { error: "Active status must be true or false." };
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
    service: {
      title,
      description,
      icon,
      is_active: body.is_active ?? true,
      sort_order: sortOrder,
    },
  };
};

export const getAdminServices = async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT ${SERVICE_COLUMNS}
    FROM public.services
    WHERE profile_id = (${profileIdQuery})
    ORDER BY sort_order ASC, title ASC, id ASC
  `);
  return respond(res, 200, rows, "Services loaded.");
};

export const createService = async (req, res) => {
  const result = validateService(req.body);
  if (result.error) {
    return respond(res, 400, null, result.error);
  }

  const values = SERVICE_FIELDS.map((field) => result.service[field]);
  const { rows } = await pool.query(
    `INSERT INTO public.services (profile_id, ${SERVICE_FIELDS.join(", ")})
     SELECT profile.id, ${values.map((_, index) => `$${index + 1}`).join(", ")}
     FROM (${profileIdQuery}) AS profile
     RETURNING ${SERVICE_COLUMNS}`,
    values,
  );
  if (!rows[0]) {
    return respond(res, 409, null, "Create a portfolio profile before adding services.");
  }
  return respond(res, 201, rows[0], "Service created.");
};

export const updateService = async (req, res) => {
  if (!isUuid(req.params.id)) {
    return respond(res, 400, null, "Service ID is invalid.");
  }
  const result = validateService(req.body);
  if (result.error) {
    return respond(res, 400, null, result.error);
  }

  const values = SERVICE_FIELDS.map((field) => result.service[field]);
  const { rows } = await pool.query(
    `UPDATE public.services
     SET ${SERVICE_FIELDS.map((field, index) => `${field} = $${index + 1}`).join(", ")}
     WHERE id = $${values.length + 1}
       AND profile_id = (${profileIdQuery})
     RETURNING ${SERVICE_COLUMNS}`,
    [...values, req.params.id],
  );
  if (!rows[0]) {
    return respond(res, 404, null, "Service not found.");
  }
  return respond(res, 200, rows[0], "Service updated.");
};

export const deleteService = async (req, res) => {
  if (!isUuid(req.params.id)) {
    return respond(res, 400, null, "Service ID is invalid.");
  }

  const { rows } = await pool.query(
    `DELETE FROM public.services
     WHERE id = $1
       AND profile_id = (${profileIdQuery})
     RETURNING id`,
    [req.params.id],
  );
  if (!rows[0]) {
    return respond(res, 404, null, "Service not found.");
  }
  return respond(res, 200, rows[0], "Service deleted.");
};
