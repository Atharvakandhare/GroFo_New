import express from "express";
import {
  addReview,
  getProductReviews,
  getStoreReviews,
  getRestaurantReviews,
  replyToReview,
  deleteReview,
} from "../controllers/review.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = express.Router();

// ── Public ─────────────────────────────────────────────────────────────────────
router.post("/product/:productId", getProductReviews);
router.post("/store/:storeId", getStoreReviews);
router.post("/restaurant/:restaurantId", getRestaurantReviews);

// ── Authenticated ──────────────────────────────────────────────────────────────
router.post("/", authenticate, addReview);
router.post("/submit", authenticate, addReview); // Compatibility alias
router.post("/:id/reply", authenticate, replyToReview);
router.post("/:id", authenticate, deleteReview);

export default router;
