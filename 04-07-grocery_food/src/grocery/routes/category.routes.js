import express from "express";
import {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "../controllers/category.controller.js";
import {
  authenticate,
  authorize,
} from "../../common/middlewares/auth.middleware.js";

const router = express.Router();

// ── Public ─────────────────────────────────────────────────────────────────────
router.post("/", getAllCategories);
router.post("/:id", getCategoryById);

// ── Admin (Manage Categories) ──────────────────────────────────────────────────
router.post("/add", authenticate, authorize("ADMIN"), createCategory);
router.post("/:id/update", authenticate, authorize("ADMIN"), updateCategory);
router.post("/:id/delete", authenticate, authorize("ADMIN"), deleteCategory);

export default router;
