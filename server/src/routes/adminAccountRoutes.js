import { Router } from "express";
import { changeAdminPassword } from "../controllers/adminAccountController.js";
import authenticateAdmin from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.put("/change-password", authenticateAdmin, asyncHandler(changeAdminPassword));

export default router;
