import { Router } from "express";
import {
  getEducation,
  getExperiences,
  getProfile,
  getProjects,
  getServices,
  getSkills,
} from "../controllers/portfolioController.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.get("/profile", asyncHandler(getProfile));
router.get("/education", asyncHandler(getEducation));
router.get("/skills", asyncHandler(getSkills));
router.get("/projects", asyncHandler(getProjects));
router.get("/experiences", asyncHandler(getExperiences));
router.get("/services", asyncHandler(getServices));

export default router;
