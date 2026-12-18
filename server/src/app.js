import cors from "cors";
import express from "express";
import helmet from "helmet";
import apiRoutes from "./routes/apiRoutes.js";
import errorHandler from "./middleware/errorHandler.js";
import pool from "./config/db.js";

const app = express();

const parseClientOrigins = () => {
  const configuredOrigins = (process.env.CLIENT_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const allowedOrigins = new Set();

  for (const origin of configuredOrigins) {
    let parsedOrigin;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      throw new Error("CLIENT_ORIGIN must contain comma-separated HTTP or HTTPS origins.");
    }

    if (
      !["http:", "https:"].includes(parsedOrigin.protocol) ||
      parsedOrigin.username ||
      parsedOrigin.password ||
      parsedOrigin.pathname !== "/" ||
      parsedOrigin.search ||
      parsedOrigin.hash
    ) {
      throw new Error("CLIENT_ORIGIN entries must be HTTP or HTTPS origins without paths.");
    }
    allowedOrigins.add(parsedOrigin.origin);
  }

  if (process.env.NODE_ENV === "production" && allowedOrigins.size === 0) {
    throw new Error("CLIENT_ORIGIN must be configured before running in production.");
  }

  if (process.env.NODE_ENV !== "production") {
    allowedOrigins.add("http://localhost:5173");
    allowedOrigins.add("http://127.0.0.1:5173");
  }

  return allowedOrigins;
};

const parseTrustProxyHops = () => {
  const value = process.env.TRUST_PROXY_HOPS || "0";
  if (!/^\d+$/.test(value)) {
    throw new Error("TRUST_PROXY_HOPS must be a non-negative integer.");
  }
  const hops = Number(value);
  if (!Number.isSafeInteger(hops) || hops > 10) {
    throw new Error("TRUST_PROXY_HOPS must be between 0 and 10.");
  }
  return hops;
};

const allowedOrigins = parseClientOrigins();
const trustProxyHops = parseTrustProxyHops();
const corsMiddleware = cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "Idempotency-Key"],
});

app.set("trust proxy", trustProxyHops);
app.use(
  helmet({
    strictTransportSecurity:
      process.env.NODE_ENV === "production" ? undefined : false,
  }),
);
app.use((req, res, next) => {
  const origin = req.get("origin");
  if (origin && !allowedOrigins.has(origin)) {
    return res.status(403).json({
      success: false,
      error: { message: "Origin is not allowed." },
    });
  }
  return corsMiddleware(req, res, next);
});
app.use(express.json({ limit: "512kb" }));

const redactSensitiveValues = (message) => {
  const sensitiveValues = Object.entries(process.env)
    .filter(([key, value]) => value && /(?:DATABASE_URL|PASSWORD|PASSWD|SECRET|TOKEN|CREDENTIAL|(?:^|_)KEY$|(?:^|_)(?:DB|PG|POSTGRES|DATABASE)_?USER(?:NAME)?$)/i.test(key))
    .map(([, value]) => value);

  if (process.env.DATABASE_URL) {
    try {
      const databaseUrl = new URL(process.env.DATABASE_URL);
      for (const credential of [databaseUrl.username, databaseUrl.password]) {
        if (credential) {
          sensitiveValues.push(credential);
          try {
            sensitiveValues.push(decodeURIComponent(credential));
          } catch {
            sensitiveValues.push(credential);
          }
        }
      }
    } catch {
      sensitiveValues.push(process.env.DATABASE_URL);
    }
  }

  return [...new Set(sensitiveValues)]
    .filter(Boolean)
    .sort((left, right) => right.length - left.length)
    .reduce((safeMessage, secret) => safeMessage.replaceAll(secret, "[REDACTED]"), message);
};

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/health/db", async (_req, res) => {
  if (!process.env.DATABASE_URL) {
    return res.status(503).json({
      status: "error",
      message: "Database is not configured",
    });
  }

  try {
    await pool.query("SELECT 1");
    return res.json({
      status: "ok",
      message: "Database connection successful",
    });
  } catch (error) {
    const code = typeof error?.code === "string" ? error.code : "UNKNOWN";
    const message = error instanceof Error ? error.message : "Unknown database error";
    console.error(`[database] Connection check failed (code: ${code}): ${redactSensitiveValues(message)}`);

    return res.status(503).json({
      status: "error",
      message: "Database connection failed",
    });
  }
});

app.use("/api", apiRoutes);
app.use("/api", (_req, res) =>
  res.status(404).json({
    success: false,
    error: { message: "API endpoint not found." },
  }),
);
app.use(errorHandler);

export default app;
