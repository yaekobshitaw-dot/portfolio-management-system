import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import { createAdminToken, getJwtSecret } from "../utils/adminJwt.js";

const invalidCredentials = (res) =>
  res.status(401).json({
    success: false,
    error: { message: "Invalid email or password." },
  });

const isValidEmail = (email) =>
  email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const login = async (req, res) => {
  const { email, password } = req.body ?? {};

  if (
    typeof email !== "string" ||
    !isValidEmail(email.trim()) ||
    typeof password !== "string" ||
    password.length === 0 ||
    password.length > 1024
  ) {
    return res.status(400).json({
      success: false,
      error: {
        message: "A valid email and a password of at most 1024 characters are required.",
      },
    });
  }

  getJwtSecret();

  const normalizedEmail = email.trim().toLowerCase();
  const { rows } = await pool.query(
    `SELECT id, email, password_hash, full_name, is_active
     FROM public.admins
     WHERE lower(email) = $1
     LIMIT 1`,
    [normalizedEmail],
  );

  const admin = rows[0];
  if (!admin || !admin.is_active) {
    return invalidCredentials(res);
  }

  const passwordMatches = await bcrypt.compare(password, admin.password_hash);
  if (!passwordMatches) {
    return invalidCredentials(res);
  }

  const token = createAdminToken(admin.id);
  return res.json({
    success: true,
    data: {
      token,
      admin: {
        id: admin.id,
        email: admin.email,
        full_name: admin.full_name,
      },
    },
  });
};

export const getCurrentAdmin = (req, res) =>
  res.json({ success: true, data: { admin: req.admin } });

export const logout = (_req, res) =>
  res.json({
    success: true,
    data: {
      message:
        "Logged out. Remove the token on the client; this JWT remains valid until expiry unless a token denylist is implemented.",
    },
  });
