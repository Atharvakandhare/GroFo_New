import express from 'express';
import {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';

const router = express.Router();

// ── Public ─────────────────────────────────────────────────────────────────────
router.get('/',       getAllCategories);
router.get('/:id',    getCategoryById);

// ── Admin only ─────────────────────────────────────────────────────────────────
router.post('/',          authenticate, authorize('ADMIN'), createCategory);
router.patch('/:id',      authenticate, authorize('ADMIN'), updateCategory);
router.delete('/:id',     authenticate, authorize('ADMIN'), deleteCategory);

export default router;
