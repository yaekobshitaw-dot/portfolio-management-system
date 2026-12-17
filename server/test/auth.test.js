import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { after, before, test } from "node:test";
import { createAuthHandlers } from "../src/controllers/authHandlers.js";
import { createAuthenticateAdmin } from "../src/middleware/createAuthenticateAdmin.js";
import asyncHandler from "../src/middleware/asyncHandler.js";
import errorHandler from "../src/middleware/errorHandler.js";
import { verifyAdminToken } from "../src/utils/adminJwt.js";

const jwtSecret = "test-secret-with-at-least-32-bytes";
const adminId = "5a45a03d-3e42-4fc6-8a4c-a920a1e35d0a";
const adminPassword = "AdminPassword123!";
let passwordHash;

before(async () => {
  process.env.JWT_SECRET = jwtSecret;
  passwordHash = await bcrypt.hash(adminPassword, 4);
});

after(() => {
  delete process.env.JWT_SECRET;
});

const createFakePool = () => {
  const revokedTokens = new Set();
  const admin = {
    id: adminId,
    email: "admin@example.com",
    full_name: "Portfolio Admin",
    password_hash: passwordHash,
    is_active: true,
  };
  const failures = new Set();

  return {
    admin,
    failures,
    revokedTokens,
    async query(sql, parameters) {
      if (sql.includes("FROM public.admin_revoked_tokens")) {
        if (failures.has("revocation-check")) {
          throw new Error("private database failure detail");
        }
        return { rows: revokedTokens.has(parameters[0]) ? [{ "?column?": 1 }] : [] };
      }

      if (sql.includes("INSERT INTO public.admin_revoked_tokens")) {
        if (failures.has("logout-insert")) {
          throw new Error("private database failure detail");
        }
        revokedTokens.add(parameters[0]);
        return { rows: [] };
      }

      if (sql.includes("FROM public.admins")) {
        const byEmail = sql.includes("lower(email)");
        const matches = byEmail
          ? admin.email === parameters[0]
          : admin.id === parameters[0] && admin.is_active;
        return { rows: matches ? [{ ...admin }] : [] };
      }

      throw new Error("Unexpected test query.");
    },
  };
};

const startTestApi = async (pool) => {
  const handlers = createAuthHandlers(pool);
  const app = express();
  const auth = express.Router();

  app.use(express.json());
  auth.post("/login", asyncHandler(handlers.login));
  auth.get("/me", createAuthenticateAdmin(pool), handlers.getCurrentAdmin);
  auth.post(
    "/logout",
    createAuthenticateAdmin(pool, { allowRevoked: true }),
    asyncHandler(handlers.logout),
  );
  app.use("/api/auth", auth);
  app.use(errorHandler);

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();

  return {
    async close() {
      server.closeAllConnections();
      await new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    },
    async request(path, { method = "GET", token, body } = {}) {
      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      if (body) {
        headers["Content-Type"] = "application/json";
      }
      return fetch(`http://127.0.0.1:${address.port}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
    },
  };
};

const login = async (api) => {
  const response = await api.request("/api/auth/login", {
    method: "POST",
    body: { email: "admin@example.com", password: adminPassword },
  });
  assert.equal(response.status, 200);
  return (await response.json()).data.token;
};

test("login issues a JWT with jti and authenticated requests work before logout", async (t) => {
  const pool = createFakePool();
  const api = await startTestApi(pool);
  t.after(() => api.close());

  const token = await login(api);
  const payload = verifyAdminToken(token, jwtSecret);
  assert.match(payload.jti, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

  const response = await api.request("/api/auth/me", { token });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.admin.id, adminId);
});

test("separately issued JWTs have distinct jti values", async (t) => {
  const pool = createFakePool();
  const api = await startTestApi(pool);
  t.after(() => api.close());

  const firstToken = await login(api);
  const secondToken = await login(api);
  const firstJti = verifyAdminToken(firstToken, jwtSecret).jti;
  const secondJti = verifyAdminToken(secondToken, jwtSecret).jti;

  assert.notEqual(firstJti, secondJti);
});

test("revoking one token does not invalidate a newly issued token", async (t) => {
  const pool = createFakePool();
  const api = await startTestApi(pool);
  t.after(() => api.close());

  const tokenA = await login(api);
  const tokenB = await login(api);
  const logoutResponse = await api.request("/api/auth/logout", {
    method: "POST",
    token: tokenA,
  });
  assert.equal(logoutResponse.status, 200);

  const revokedTokenResponse = await api.request("/api/auth/me", { token: tokenA });
  assert.equal(revokedTokenResponse.status, 401);

  const validTokenResponse = await api.request("/api/auth/me", { token: tokenB });
  assert.equal(validTokenResponse.status, 200);
  assert.equal((await validTokenResponse.json()).data.admin.id, adminId);
});

test("logout revokes the token and repeated logout stays successful", async (t) => {
  const pool = createFakePool();
  const api = await startTestApi(pool);
  t.after(() => api.close());
  const token = await login(api);

  const firstLogout = await api.request("/api/auth/logout", {
    method: "POST",
    token,
  });
  assert.equal(firstLogout.status, 200);
  assert.equal((await firstLogout.json()).success, true);
  assert.equal(pool.revokedTokens.size, 1);

  const repeatedLogout = await api.request("/api/auth/logout", {
    method: "POST",
    token,
  });
  assert.equal(repeatedLogout.status, 200);
  assert.equal(pool.revokedTokens.size, 1);

  const protectedRequest = await api.request("/api/auth/me", { token });
  assert.equal(protectedRequest.status, 401);
  assert.equal(pool.revokedTokens.size, 1);
});

test("logout rejects expired tokens without recording a revocation", async (t) => {
  const pool = createFakePool();
  const api = await startTestApi(pool);
  t.after(() => api.close());

  const expiredToken = jwt.sign(
    { sub: adminId, pver: "old-version", jti: "67015246-f4e1-4de0-aaef-8b2a1b49167f" },
    jwtSecret,
    {
      algorithm: "HS256",
      audience: "portfolio-system-admin",
      issuer: "portfolio-system-api",
      expiresIn: -1,
    },
  );
  const response = await api.request("/api/auth/logout", {
    method: "POST",
    token: expiredToken,
  });

  assert.equal(response.status, 401);
  assert.equal(pool.revokedTokens.size, 0);
});

test("invalid, expired, and legacy tokens without jti are rejected", async (t) => {
  const pool = createFakePool();
  const api = await startTestApi(pool);
  t.after(() => api.close());

  const noJtiToken = jwt.sign(
    { sub: adminId, pver: "old-version" },
    jwtSecret,
    { algorithm: "HS256", audience: "portfolio-system-admin", issuer: "portfolio-system-api", expiresIn: "1h" },
  );
  const expiredToken = jwt.sign(
    { sub: adminId, pver: "old-version", jti: "67015246-f4e1-4de0-aaef-8b2a1b49167f" },
    jwtSecret,
    { algorithm: "HS256", audience: "portfolio-system-admin", issuer: "portfolio-system-api", expiresIn: -1 },
  );

  for (const token of ["not-a-jwt", noJtiToken, expiredToken]) {
    const response = await api.request("/api/auth/me", { token });
    assert.equal(response.status, 401);
  }
});

test("database failures return generic errors without exposing details", async (t) => {
  const pool = createFakePool();
  pool.failures.add("revocation-check");
  const api = await startTestApi(pool);
  t.after(() => api.close());
  const token = await login(api);

  const authFailure = await api.request("/api/auth/me", { token });
  assert.equal(authFailure.status, 500);
  assert.doesNotMatch(await authFailure.text(), /private database failure detail/);

  pool.failures.delete("revocation-check");
  pool.failures.add("logout-insert");
  const logoutFailure = await api.request("/api/auth/logout", {
    method: "POST",
    token,
  });
  assert.equal(logoutFailure.status, 500);
  assert.doesNotMatch(await logoutFailure.text(), /private database failure detail/);
});

test("password changes continue to invalidate previously issued tokens", async (t) => {
  const pool = createFakePool();
  const api = await startTestApi(pool);
  t.after(() => api.close());
  const token = await login(api);
  pool.admin.password_hash = await bcrypt.hash("AnotherPassword123!", 4);

  const response = await api.request("/api/auth/me", { token });
  assert.equal(response.status, 401);
});
