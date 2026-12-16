import { Router } from "express";
import {
  createSkill,
  deleteSkill,
  getAdminSkills,
  updateSkill,
} from "../controllers/adminSkillsController.js";
import authenticateAdmin from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.use(authenticateAdmin);
router.get("/", asyncHandler(getAdminSkills));
router.post("/", asyncHandler(createSkill));
router.put("/:id", asyncHandler(updateSkill));
router.delete("/:id", asyncHandler(deleteSkill));

export default router;
