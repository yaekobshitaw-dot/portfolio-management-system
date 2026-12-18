import { Router } from "express";
import {
  createPost,
  deletePost,
  getPublishedPost,
  listPublishedCategories,
  listPublishedPosts,
} from "../controllers/blogController.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.get("/", asyncHandler(listPublishedPosts));
router.get("/categories", asyncHandler(listPublishedCategories));
router.get("/:slug", asyncHandler(getPublishedPost));

export default router;
