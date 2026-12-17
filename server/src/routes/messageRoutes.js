import { Router } from "express";
import { createMessage } from "../controllers/messageController.js";
import asyncHandler from "../middleware/asyncHandler.js";
import { contactSubmissionLimiter } from "../middleware/rateLimiters.js";

const router = Router();

router.post("/messages", contactSubmissionLimiter, asyncHandler(createMessage));

export default router;
