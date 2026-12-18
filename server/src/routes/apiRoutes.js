import { Router } from "express";
import adminAccountRoutes from "./adminAccountRoutes.js";
import adminBlogRoutes from "./adminBlogRoutes.js";
import adminDashboardRoutes from "./adminDashboardRoutes.js";
import adminEducationRoutes from "./adminEducationRoutes.js";
import adminExperiencesRoutes from "./adminExperiencesRoutes.js";
import adminMessagesRoutes from "./adminMessagesRoutes.js";
import adminNotificationsRoutes from "./adminNotificationsRoutes.js";
import adminProfileRoutes from "./adminProfileRoutes.js";
import adminProjectsRoutes from "./adminProjectsRoutes.js";
import adminServicesRoutes from "./adminServicesRoutes.js";
import adminSkillsRoutes from "./adminSkillsRoutes.js";
import authRoutes from "./authRoutes.js";
import blogRoutes from "./blogRoutes.js";
import messageRoutes from "./messageRoutes.js";
import portfolioRoutes from "./portfolioRoutes.js";
import settingsRoutes from "./settingsRoutes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/admin/account", adminAccountRoutes);
router.use("/admin/blog", adminBlogRoutes);
router.use("/admin/dashboard", adminDashboardRoutes);
router.use("/admin/education", adminEducationRoutes);
router.use("/admin/experiences", adminExperiencesRoutes);
router.use("/admin/messages", adminMessagesRoutes);
router.use("/admin/notifications", adminNotificationsRoutes);
router.use("/admin/profile", adminProfileRoutes);
router.use("/admin/projects", adminProjectsRoutes);
router.use("/admin/services", adminServicesRoutes);
router.use("/admin/skills", adminSkillsRoutes);
router.use(settingsRoutes);
router.use("/blog", blogRoutes);
router.use(portfolioRoutes);
router.use(messageRoutes);

export default router;
