import { Router } from "express";
import {
  createService,
  deleteService,
  getAdminServices,
  updateService,
} from "../controllers/adminServicesController.js";
import authenticateAdmin from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.use(authenticateAdmin);
router.get("/", asyncHandler(getAdminServices));
router.post("/", asyncHandler(createService));
router.put("/:id", asyncHandler(updateService));
router.delete("/:id", asyncHandler(deleteService));

export default router;
