import pool from "../config/db.js";

const MESSAGE_STATUSES = new Set(["new", "read", "replied", "archived"]);
const MESSAGE_COLUMNS = `
  id, sender_name, sender_email, subject, body, status, read_at, replied_at,
  created_at, updated_at
`;

const respond = (res, status, data, message) =>
  res.status(status).json({ success: status < 400, data, message });

const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export const getAdminMessages = async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT ${MESSAGE_COLUMNS}
    FROM public.messages
    ORDER BY created_at DESC, id DESC
  `);
  return respond(res, 200, rows, "Messages loaded.");
};

export const getAdminMessage = async (req, res) => {
  if (!isUuid(req.params.id)) {
    return respond(res, 400, null, "Message ID is invalid.");
  }

  const { rows } = await pool.query(
    `SELECT ${MESSAGE_COLUMNS}
     FROM public.messages
     WHERE id = $1`,
    [req.params.id],
  );
  if (!rows[0]) {
    return respond(res, 404, null, "Message not found.");
  }
  return respond(res, 200, rows[0], "Message loaded.");
};

export const updateAdminMessageStatus = async (req, res) => {
  if (!isUuid(req.params.id)) {
    return respond(res, 400, null, "Message ID is invalid.");
  }
  if (
    !req.body ||
    typeof req.body !== "object" ||
    Array.isArray(req.body) ||
    !MESSAGE_STATUSES.has(req.body.status)
  ) {
    return respond(
      res,
      400,
      null,
      "Status must be new, read, replied, or archived.",
    );
  }

  const { rows } = await pool.query(
    `UPDATE public.messages
     SET status = $1,
         read_at = CASE
           WHEN $1 = 'new' THEN NULL
           ELSE COALESCE(read_at, NOW())
         END
     WHERE id = $2
     RETURNING ${MESSAGE_COLUMNS}`,
    [req.body.status, req.params.id],
  );
  if (!rows[0]) {
    return respond(res, 404, null, "Message not found.");
  }
  return respond(res, 200, rows[0], "Message status updated.");
};

export const deleteAdminMessage = async (req, res) => {
  if (!isUuid(req.params.id)) {
    return respond(res, 400, null, "Message ID is invalid.");
  }

  const { rows } = await pool.query(
    `DELETE FROM public.messages
     WHERE id = $1
     RETURNING id`,
    [req.params.id],
  );
  if (!rows[0]) {
    return respond(res, 404, null, "Message not found.");
  }
  return respond(res, 200, rows[0], "Message deleted.");
};
