import express from 'express';
import {
  addReview,
  getProductReviews,
  getStoreReviews,
  getRestaurantReviews,
  replyToReview,
  deleteReview,
} from '../controllers/review.controller.js';
import { authenticate } from '../shared/middlewares/auth.middleware.js';

const router = express.Router();

// ── Public ─────────────────────────────────────────────────────────────────────
router.get('/product/:productId',  getProductReviews);
router.get('/store/:storeId',      getStoreReviews);
router.get('/restaurant/:restaurantId', getRestaurantReviews);

// ── Authenticated ──────────────────────────────────────────────────────────────
router.post('/',                   authenticate, addReview);
router.post('/submit',             authenticate, addReview); // Compatibility alias
router.patch('/:id/reply',         authenticate, replyToReview);
router.delete('/:id',              authenticate, deleteReview);

export default router;
