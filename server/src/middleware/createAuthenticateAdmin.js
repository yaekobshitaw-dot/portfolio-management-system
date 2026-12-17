import jwt from "jsonwebtoken";
import {
  getJwtSecret,
  isCurrentPasswordVersion,
  verifyAdminToken,
} from "../utils/adminJwt.js";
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

export const createAuthenticateAdmin = (pool, { allowRevoked = false } = {}) =>
  asyncHandler(async (req, res, next) => {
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

    if (
      !payload ||
      typeof payload !== "object" ||
      !isUuid(payload.sub) ||
      !isUuid(payload.jti)
    ) {
      return unauthorized(res);
    }

    const { rows: revokedRows } = await pool.query(
      `SELECT 1
       FROM public.admin_revoked_tokens
       WHERE jti = $1
       LIMIT 1`,
      [payload.jti],
    );
    if (revokedRows.length > 0 && !allowRevoked) {
      return unauthorized(res);
    }

    const { rows } = await pool.query(
      `SELECT id, email, full_name, password_hash
       FROM public.admins
       WHERE id = $1 AND is_active = true
       LIMIT 1`,
      [payload.sub],
    );

    const adminRecord = rows[0];
    if (
      !adminRecord ||
      !isCurrentPasswordVersion(adminRecord.password_hash, payload.pver)
    ) {
      return unauthorized(res);
    }

    req.admin = {
      id: adminRecord.id,
      email: adminRecord.email,
      full_name: adminRecord.full_name,
    };
    req.auth = {
      jti: payload.jti,
      adminId: payload.sub,
      expiresAt: new Date(payload.exp * 1000),
    };
    return next();
  });
