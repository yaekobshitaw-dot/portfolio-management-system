import express, { Router } from "express";
import {
  getAdminSettings,
  getPublicSettings,
  updateAdminSettings,
  uploadSettingsAsset,
} from "../controllers/settingsController.js";
import authenticateAdmin from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.get("/settings", asyncHandler(getPublicSettings));
router.get("/admin/settings", authenticateAdmin, asyncHandler(getAdminSettings));
router.put("/admin/settings", authenticateAdmin, asyncHandler(updateAdminSettings));
router.post(
  "/admin/settings/assets/:type",
  authenticateAdmin,
  express.raw({
    type: ["image/jpeg", "image/png", "image/webp"],
    limit: "5mb",
  }),
  asyncHandler(uploadSettingsAsset),
);

export default router;
