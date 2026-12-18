import { Router } from "express";
import {
  deleteNotification,
  getNotifications,
  getUnreadCount,
  markAllAsRead,
  updateNotificationStatus,
} from "../controllers/adminNotificationsController.js";
import authenticateAdmin from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.use(authenticateAdmin);
router.get("/", asyncHandler(getNotifications));
router.get("/unread-count", asyncHandler(getUnreadCount));
router.patch("/read-all", asyncHandler(markAllAsRead));
router.patch("/:id", asyncHandler(updateNotificationStatus));
router.delete("/:id", asyncHandler(deleteNotification));

export default router;
