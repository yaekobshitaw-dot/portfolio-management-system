import pool from "../config/db.js";
import { createAuthenticateAdmin } from "./createAuthenticateAdmin.js";

const authenticateAdmin = createAuthenticateAdmin(pool);

export const authenticateAdminForLogout = createAuthenticateAdmin(pool, {
  allowRevoked: true,
});

export default authenticateAdmin;
