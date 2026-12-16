import { Router } from "express";
import {
  deleteAdminMessage,
  getAdminMessage,
  getAdminMessages,
  updateAdminMessageStatus,
} from "../controllers/adminMessagesController.js";
import authenticateAdmin from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.use(authenticateAdmin);
router.get("/", asyncHandler(getAdminMessages));
router.get("/:id", asyncHandler(getAdminMessage));
router.patch("/:id/status", asyncHandler(updateAdminMessageStatus));
router.delete("/:id", asyncHandler(deleteAdminMessage));

export default router;
