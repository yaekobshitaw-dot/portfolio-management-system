import pool from "../config/db.js";
import { createAuthHandlers } from "./authHandlers.js";

const { login, getCurrentAdmin, logout } = createAuthHandlers(pool);

export { getCurrentAdmin, login, logout };
