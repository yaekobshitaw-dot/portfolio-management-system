import { Router } from "express";
import {
  getCurrentAdmin,
  login,
  logout,
} from "../controllers/authController.js";
import authenticateAdmin from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.post("/login", asyncHandler(login));
router.get("/me", authenticateAdmin, getCurrentAdmin);
router.post("/logout", authenticateAdmin, logout);

export default router;
