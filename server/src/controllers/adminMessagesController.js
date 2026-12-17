import pool from "../config/db.js";

const MESSAGE_STATUSES = new Set(["new", "read", "replied", "archived"]);
const MESSAGE_PAGE_SIZE = 10;
const MESSAGE_COLUMNS = `
  id, sender_name, sender_email, subject, body, status, read_at, replied_at,
  created_at, updated_at
`;

const respond = (res, status, data, message) =>
  res.status(status).json({ success: status < 400, data, message });

const respondWithMeta = (res, status, data, message, meta) =>
  res.status(status).json({ success: status < 400, data, message, meta });

const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

const parsePage = (value) => {
  if (value === undefined) return 1;
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return null;

  const page = Number(value);
  return Number.isSafeInteger(page) &&
    page <= Math.floor(Number.MAX_SAFE_INTEGER / MESSAGE_PAGE_SIZE)
    ? page
    : null;
};

export const getAdminMessages = async (req, res) => {
  const page = parsePage(req.query.page);
  const status = req.query.status === undefined ? "all" : req.query.status;
  const searchValue = req.query.search === undefined ? "" : req.query.search;

  if (page === null) {
    return respond(res, 400, null, "Page must be a positive integer.");
  }
  if (typeof status !== "string" || (status !== "all" && !MESSAGE_STATUSES.has(status))) {
    return respond(
      res,
      400,
      null,
      "Status must be all, new, read, replied, or archived.",
    );
  }
  if (typeof searchValue !== "string") {
    return respond(res, 400, null, "Search must be a string.");
  }
  const search = searchValue.trim();
  if (search.length > 200) {
    return respond(res, 400, null, "Search must be at most 200 characters.");
  }

  const searchPattern = search ? `%${search}%` : null;
  const queryValues = [status, searchPattern];
  const { rows: countRows } = await pool.query(
    `SELECT
       COUNT(*) FILTER (
         WHERE ($1 = 'all' OR status = $1)
           AND ($2::text IS NULL
             OR sender_name ILIKE $2
             OR sender_email ILIKE $2
             OR COALESCE(subject, '') ILIKE $2)
       ) AS total_count,
       COUNT(*) FILTER (WHERE status = 'new') AS unread_count
     FROM public.messages`,
    queryValues,
  );
  const { rows } = await pool.query(
    `SELECT ${MESSAGE_COLUMNS}
     FROM public.messages
     WHERE ($1 = 'all' OR status = $1)
       AND ($2::text IS NULL
         OR sender_name ILIKE $2
         OR sender_email ILIKE $2
         OR COALESCE(subject, '') ILIKE $2)
     ORDER BY created_at DESC, id DESC
     LIMIT $3 OFFSET $4`,
    [...queryValues, MESSAGE_PAGE_SIZE, (page - 1) * MESSAGE_PAGE_SIZE],
  );
  const total = Number(countRows[0].total_count);

  return respondWithMeta(res, 200, rows, "Messages loaded.", {
    page,
    pageSize: MESSAGE_PAGE_SIZE,
    total,
    totalPages: Math.ceil(total / MESSAGE_PAGE_SIZE),
    unreadCount: Number(countRows[0].unread_count),
  });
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
         END,
         replied_at = CASE
           WHEN $1 = 'replied' THEN COALESCE(replied_at, NOW())
           ELSE replied_at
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
