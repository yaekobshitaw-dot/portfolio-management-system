import dotenv from "dotenv";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";
import { fileURLToPath } from "node:url";

dotenv.config({ path: fileURLToPath(new URL("../../.env", import.meta.url)) });

const { Pool } = pg;
const serverRoot = fileURLToPath(new URL("../../", import.meta.url));
const caCertPath = resolve(
  serverRoot,
  process.env.DB_CA_CERT_PATH?.trim() || "certs/supabase-prod-ca.crt",
);

let databaseCa;
try {
  databaseCa = readFileSync(caCertPath, "utf8");
} catch (error) {
  if (error?.code === "ENOENT") {
    throw new Error(
      "Supabase PostgreSQL CA certificate is missing. Place the certificate at server/certs/supabase-prod-ca.crt or set DB_CA_CERT_PATH.",
    );
  }
  throw new Error(
    "Supabase PostgreSQL CA certificate could not be read. Check DB_CA_CERT_PATH and file permissions.",
  );
}

const getConnectionString = () => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return undefined;
  }

  let url;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error("DATABASE_URL must be a PostgreSQL connection URI.");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol)) {
    throw new Error("DATABASE_URL must use the postgres or postgresql protocol.");
  }

  // Keep DATABASE_URL SSL options from overriding the explicit CA and verification settings.
  for (const key of [...url.searchParams.keys()]) {
    if (
      ["sslmode", "sslcert", "sslkey", "sslrootcert", "sslpassword"].includes(
        key.toLowerCase(),
      )
    ) {
      url.searchParams.delete(key);
    }
  }

  return url.toString();
};

const pool = new Pool({
  connectionString: getConnectionString(),
  ssl: {
    ca: databaseCa,
    rejectUnauthorized: true,
  },
  connectionTimeoutMillis: 5000,
});

export default pool;
