import express, { Router } from "express";
import {
  createProject,
  deleteProject,
  getAdminProjects,
  uploadProjectImage,
  updateProject,
} from "../controllers/adminProjectsController.js";
import authenticateAdmin from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.use(authenticateAdmin);
router.get("/", asyncHandler(getAdminProjects));
router.post(
  "/images",
  express.raw({
    type: ["image/jpeg", "image/png", "image/webp"],
    limit: "5mb",
  }),
  asyncHandler(uploadProjectImage),
);
router.post("/", asyncHandler(createProject));
router.put("/:id", asyncHandler(updateProject));
router.delete("/:id", asyncHandler(deleteProject));

export default router;
