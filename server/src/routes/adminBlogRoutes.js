import express, { Router } from "express";
import {
  createPost,
  deletePost,
  listAdminPosts,
  updatePost,
  updatePostStatus,
  uploadBlogImage,
} from "../controllers/blogController.js";
import authenticateAdmin from "../middleware/authenticateAdmin.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.use(authenticateAdmin);
router.get("/", asyncHandler(listAdminPosts));
router.post(
  "/images",
  express.raw({
    type: ["image/jpeg", "image/png", "image/webp"],
    limit: "5mb",
  }),
  asyncHandler(uploadBlogImage),
);
router.post("/", asyncHandler(createPost));
router.put("/:id", asyncHandler(updatePost));
router.patch("/:id/status", asyncHandler(updatePostStatus));
router.delete("/:id", asyncHandler(deletePost));

export default router;
