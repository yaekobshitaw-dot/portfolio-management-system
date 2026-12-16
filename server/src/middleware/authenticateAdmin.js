import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import { getJwtSecret, verifyAdminToken } from "../utils/adminJwt.js";
import asyncHandler from "./asyncHandler.js";

const unauthorized = (res) =>
  res.status(401).json({
    success: false,
    data: null,
    message: "Invalid or expired authentication token.",
    error: { message: "Invalid or expired authentication token." },
  });

const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

const authenticateAdmin = asyncHandler(async (req, res, next) => {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    return unauthorized(res);
  }

  const secret = getJwtSecret();
  let payload;
  try {
    payload = verifyAdminToken(match[1], secret);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return unauthorized(res);
    }
    throw error;
  }

  if (!payload || typeof payload !== "object" || !isUuid(payload.sub)) {
    return unauthorized(res);
  }

  const { rows } = await pool.query(
    `SELECT id, email, full_name
     FROM public.admins
     WHERE id = $1 AND is_active = true
     LIMIT 1`,
    [payload.sub],
  );

  if (!rows[0]) {
    return unauthorized(res);
  }

  req.admin = rows[0];
  return next();
});

export default authenticateAdmin;
