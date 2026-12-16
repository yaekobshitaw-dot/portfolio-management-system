import { Router } from "express";
import {
  getAdminProfile,
  updateAdminProfile,
} from "../controllers/adminProfileController.js";
import authenticateAdmin from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.get("/", authenticateAdmin, asyncHandler(getAdminProfile));
router.put("/", authenticateAdmin, asyncHandler(updateAdminProfile));

export default router;
