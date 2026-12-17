import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";

const issuer = "portfolio-system-api";
const audience = "portfolio-system-admin";
const tokenLifetimeSeconds = 60 * 60;

export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    const error = new Error("JWT_SECRET must be configured with at least 32 bytes.");
    error.status = 503;
    error.code = "AUTH_CONFIG";
    throw error;
  }

  return secret;
};

const createPasswordVersion = (passwordHash) =>
  createHmac("sha256", getJwtSecret()).update(passwordHash).digest("base64url");

export const isCurrentPasswordVersion = (passwordHash, tokenVersion) => {
  if (typeof tokenVersion !== "string") {
    return false;
  }

  const expected = Buffer.from(createPasswordVersion(passwordHash));
  const actual = Buffer.from(tokenVersion);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
};

export const createAdminToken = (adminId, passwordHash) =>
  jwt.sign(
    {
      sub: adminId,
      pver: createPasswordVersion(passwordHash),
      jti: randomUUID(),
    },
    getJwtSecret(),
    {
      algorithm: "HS256",
      audience,
      expiresIn: "1h",
      issuer,
    },
  );

export const verifyAdminToken = (token, secret) => {
  const payload = jwt.verify(token, secret, {
    algorithms: ["HS256"],
    audience,
    issuer,
    maxAge: "1h",
  });
  if (
    !payload ||
    typeof payload !== "object" ||
    !Number.isInteger(payload.exp) ||
    !Number.isInteger(payload.iat) ||
    payload.exp - payload.iat > tokenLifetimeSeconds
  ) {
    throw new jwt.JsonWebTokenError("Invalid token lifetime.");
  }
  return payload;
};
