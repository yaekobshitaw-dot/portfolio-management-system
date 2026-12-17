import bcrypt from "bcryptjs";
import pool from "../config/db.js";

const isStrongPassword = (password) =>
  Array.from(password).length >= 12 &&
  /\p{Lu}/u.test(password) &&
  /\p{Ll}/u.test(password) &&
  /\p{N}/u.test(password) &&
  /[\p{P}\p{S}]/u.test(password);

const invalidRequest = (res, message) =>
  res.status(400).json({
    success: false,
    error: { message },
  });

export const changeAdminPassword = async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body ?? {};

  if (
    typeof currentPassword !== "string" ||
    currentPassword.length === 0 ||
    currentPassword.length > 1024
  ) {
    return invalidRequest(res, "Enter your current password.");
  }
  if (typeof newPassword !== "string" || typeof confirmPassword !== "string") {
    return invalidRequest(res, "Enter and confirm your new password.");
  }
  if (newPassword !== confirmPassword) {
    return invalidRequest(res, "New password and confirmation do not match.");
  }
  if (Buffer.byteLength(newPassword, "utf8") > 72) {
    return invalidRequest(res, "New password must be 72 UTF-8 bytes or fewer.");
  }
  if (!isStrongPassword(newPassword)) {
    return invalidRequest(
      res,
      "New password must be at least 12 characters and include an uppercase letter, a lowercase letter, a number, and a special character.",
    );
  }
  if (newPassword === currentPassword) {
    return invalidRequest(res, "New password must be different from your current password.");
  }

  const { rows } = await pool.query(
    `SELECT password_hash
     FROM public.admins
     WHERE id = $1 AND is_active = true
     LIMIT 1`,
    [req.admin.id],
  );
  const admin = rows[0];
  if (!admin) {
    return res.status(401).json({
      success: false,
      error: { message: "Your admin session is no longer valid." },
    });
  }

  const currentPasswordMatches = await bcrypt.compare(
    currentPassword,
    admin.password_hash,
  );
  if (!currentPasswordMatches) {
    return invalidRequest(res, "Current password is incorrect.");
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const updateResult = await pool.query(
    `UPDATE public.admins
     SET password_hash = $1
     WHERE id = $2 AND password_hash = $3 AND is_active = true`,
    [passwordHash, req.admin.id, admin.password_hash],
  );
  if (updateResult.rowCount !== 1) {
    return res.status(409).json({
      success: false,
      error: { message: "Your password changed during this request. Please try again." },
    });
  }

  return res.json({
    success: true,
    data: null,
    message: "Your password has been changed.",
  });
};
