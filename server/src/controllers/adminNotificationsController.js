import pool from "../config/db.js";

const PAGE_SIZE = 25;
const NOTIFICATION_COLUMNS = "id, title, message, is_read, created_at";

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

export const createNotificationHandlers = (db) => {
  const getNotifications = async (req, res) => {
    const page = parsePage(req.query.page);
    const filter = req.query.status === undefined ? "all" : req.query.status;
    if (page === null) return respond(res, 400, null, "Page must be a positive integer.");
    if (!["all", "read", "unread"].includes(filter)) {
      return respond(res, 400, null, "Status must be all, read, or unread.");
    }
    const isRead = filter === "all" ? null : filter === "read";
    const { rows: countRows } = await db.query(
      `SELECT
         COUNT(*) FILTER (WHERE $1::boolean IS NULL OR is_read = $1) AS total_count,
         COUNT(*) FILTER (WHERE is_read = false) AS unread_count
       FROM public.admin_notifications`,
      [isRead],
    );
    const { rows } = await db.query(
      `SELECT ${NOTIFICATION_COLUMNS}
       FROM public.admin_notifications
       WHERE $1::boolean IS NULL OR is_read = $1
       ORDER BY created_at DESC, id DESC
       LIMIT $2 OFFSET $3`,
      [isRead, PAGE_SIZE, (page - 1) * PAGE_SIZE],
    );
    const total = Number(countRows[0].total_count);
    return respond(res, 200, rows, "Notifications loaded.", {
      page,
      pageSize: PAGE_SIZE,
      total,
      totalPages: Math.ceil(total / PAGE_SIZE),
      unreadCount: Number(countRows[0].unread_count),
    });
  };

  const getUnreadCount = async (_req, res) => {
    const { rows } = await db.query(
      "SELECT COUNT(*) AS unread_count FROM public.admin_notifications WHERE is_read = false",
    );
    return respond(res, 200, { unreadCount: Number(rows[0].unread_count) }, "Unread count loaded.");
  };

  const updateNotificationStatus = async (req, res) => {
    if (!isUuid(req.params.id)) return respond(res, 400, null, "Notification ID is invalid.");
    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body) ||
      Object.keys(req.body).length !== 1 ||
      typeof req.body.is_read !== "boolean"
    ) {
      return respond(res, 400, null, "is_read must be true or false.");
    }
    const { rows } = await db.query(
      `UPDATE public.admin_notifications
       SET is_read = $1
       WHERE id = $2
       RETURNING ${NOTIFICATION_COLUMNS}`,
      [req.body.is_read, req.params.id],
    );
    if (!rows[0]) return respond(res, 404, null, "Notification not found.");
    return respond(res, 200, rows[0], "Notification status updated.");
  };

  const markAllAsRead = async (_req, res) => {
    const { rowCount } = await db.query(
      "UPDATE public.admin_notifications SET is_read = true WHERE is_read = false",
    );
    return respond(res, 200, { updated: rowCount }, "All notifications marked as read.");
  };

  const deleteNotification = async (req, res) => {
    if (!isUuid(req.params.id)) return respond(res, 400, null, "Notification ID is invalid.");
    const { rows } = await db.query(
      "DELETE FROM public.admin_notifications WHERE id = $1 RETURNING id",
      [req.params.id],
    );
    if (!rows[0]) return respond(res, 404, null, "Notification not found.");
    return respond(res, 200, rows[0], "Notification deleted.");
  };

  return {
    getNotifications,
    getUnreadCount,
    updateNotificationStatus,
    markAllAsRead,
    deleteNotification,
  };
};

const handlers = createNotificationHandlers(pool);

export const {
  getNotifications,
  getUnreadCount,
  updateNotificationStatus,
  markAllAsRead,
  deleteNotification,
} = handlers;
