import bcrypt from "bcryptjs";
import { createAdminToken, getJwtSecret } from "../utils/adminJwt.js";

const invalidCredentials = (res) =>
  res.status(401).json({
    success: false,
    error: { message: "Invalid email or password." },
  });

const isValidEmail = (email) =>
  email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const createAuthHandlers = (pool) => ({
  login: async (req, res) => {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== "string" ||
      !isValidEmail(email.trim()) ||
      typeof password !== "string" ||
      password.length === 0 ||
      password.length > 1024 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        error: {
          message: "A valid email and password of no more than 72 UTF-8 bytes are required.",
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

    const token = createAdminToken(admin.id, admin.password_hash);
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
  },

  getCurrentAdmin: (req, res) =>
    res.json({ success: true, data: { admin: req.admin } }),

  logout: async (req, res) => {
    const { jti, adminId, expiresAt } = req.auth;
    await pool.query(
      `INSERT INTO public.admin_revoked_tokens (jti, admin_id, expires_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (jti) DO NOTHING`,
      [jti, adminId, expiresAt],
    );

    return res.json({
      success: true,
      data: { message: "Logged out." },
    });
  },
});
