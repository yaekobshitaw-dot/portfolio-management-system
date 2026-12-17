import { Router } from "express";
import { getAdminDashboardStats } from "../controllers/adminDashboardController.js";
import authenticateAdmin from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.use(authenticateAdmin);
router.get("/stats", asyncHandler(getAdminDashboardStats));

export default router;
