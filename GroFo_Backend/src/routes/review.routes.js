import express from 'express';
import {
  addReview,
  getProductReviews,
  getStoreReviews,
  deleteReview,
} from '../controllers/review.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = express.Router();

// ── Public ─────────────────────────────────────────────────────────────────────
router.get('/product/:productId',  getProductReviews);
router.get('/store/:storeId',      getStoreReviews);

// ── Authenticated ──────────────────────────────────────────────────────────────
router.post('/',                   authenticate, addReview);
router.delete('/:id',              authenticate, deleteReview);

export default router;
