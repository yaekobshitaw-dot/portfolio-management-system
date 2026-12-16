import { Router } from "express";
import {
  createEducation,
  deleteEducation,
  getAdminEducation,
  updateEducation,
} from "../controllers/adminEducationController.js";
import authenticateAdmin from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.use(authenticateAdmin);
router.get("/", asyncHandler(getAdminEducation));
router.post("/", asyncHandler(createEducation));
router.put("/:id", asyncHandler(updateEducation));
router.delete("/:id", asyncHandler(deleteEducation));

export default router;
