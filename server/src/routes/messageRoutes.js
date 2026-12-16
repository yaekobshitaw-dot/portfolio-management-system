import { Router } from "express";
import { createMessage } from "../controllers/messageController.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.post("/messages", asyncHandler(createMessage));

export default router;
