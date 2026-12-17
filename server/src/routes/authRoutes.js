import { Router } from "express";
import {
  getCurrentAdmin,
  login,
  logout,
} from "../controllers/authController.js";
import authenticateAdmin, {
  authenticateAdminForLogout,
} from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";
import { adminLoginLimiter } from "../middleware/rateLimiters.js";

const router = Router();

router.post("/login", adminLoginLimiter, asyncHandler(login));
router.get("/me", authenticateAdmin, getCurrentAdmin);
router.post("/logout", authenticateAdminForLogout, asyncHandler(logout));

export default router;
