import jwt from "jsonwebtoken";

const issuer = "portfolio-system-api";
const audience = "portfolio-system-admin";

export const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    const error = new Error("JWT_SECRET is not configured.");
    error.status = 503;
    error.code = "AUTH_CONFIG";
    throw error;
  }

  return process.env.JWT_SECRET;
};

export const createAdminToken = (adminId) =>
  jwt.sign(
    { sub: adminId },
    getJwtSecret(),
    {
      algorithm: "HS256",
      audience,
      expiresIn: "1h",
      issuer,
    },
  );

export const verifyAdminToken = (token, secret) =>
  jwt.verify(token, secret, {
    algorithms: ["HS256"],
    audience,
    issuer,
  });
