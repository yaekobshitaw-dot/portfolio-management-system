import cors from "cors";
import express from "express";
import apiRoutes from "./routes/apiRoutes.js";
import errorHandler from "./middleware/errorHandler.js";
import pool from "./config/db.js";

const app = express();

const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  ...(process.env.CLIENT_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
]);

app.use(
  cors({
    origin(origin, callback) {
      callback(null, !origin || allowedOrigins.has(origin));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json({ limit: "10kb" }));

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
