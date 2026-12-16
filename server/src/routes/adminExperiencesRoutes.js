import { Router } from "express";
import {
  createExperience,
  deleteExperience,
  getAdminExperiences,
  updateExperience,
} from "../controllers/adminExperiencesController.js";
import authenticateAdmin from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.use(authenticateAdmin);
router.get("/", asyncHandler(getAdminExperiences));
router.post("/", asyncHandler(createExperience));
router.put("/:id", asyncHandler(updateExperience));
router.delete("/:id", asyncHandler(deleteExperience));

export default router;
