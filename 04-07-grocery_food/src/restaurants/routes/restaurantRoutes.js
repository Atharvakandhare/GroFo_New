import express from "express";
const router = express.Router();
import * as restaurantController from "../controllers/restaurantController.js";
import * as adminController from "../controllers/adminController.js";
import * as couponController from "../controllers/couponController.js";
import * as adController from "../controllers/adController.js";
import {
  authenticate,
  authorize,
} from "../../common/middlewares/auth.middleware.js";

/**
 * Public Restaurant Discovery Routes
 */
router.post("/", restaurantController.getAllRestaurants);
router.post("/search", restaurantController.searchRestaurants);

// --- Public Coupon API (used by consumer app) ---
router.post("/coupons/validate", couponController.validateCoupon);
router.post("/:restaurantId/coupons", couponController.getPublicCoupons);

/**
 * Admin Management Routes (Protected)
 */
router.post(
  "/admin/pending",
  authenticate,
  authorize("ADMIN"),
  adminController.getPendingRestaurants,
);
router.post(
  "/admin/approve",
  authenticate,
  authorize("ADMIN"),
  adminController.approveRestaurant,
);
router.post(
  "/admin/reject",
  authenticate,
  authorize("ADMIN"),
  adminController.rejectRestaurant,
);
router.post(
  "/admin/list",
  authenticate,
  authorize("ADMIN"),
  adminController.getAllRestaurantsAdmin,
);
router.post(
  "/admin/details/:id",
  authenticate,
  authorize("ADMIN"),
  adminController.getRestaurantDetailsAdmin,
);

// Admin Ad Management Routes
router.post(
  "/admin/ads",
  authenticate,
  authorize("ADMIN"),
  adController.getPendingAds,
);
router.post(
  "/admin/ads/all",
  authenticate,
  authorize("ADMIN"),
  adController.getAllAds,
);
router.post(
  "/admin/ads/approve",
  authenticate,
  authorize("ADMIN"),
  adController.approveAd,
);
router.post(
  "/admin/ads/reject",
  authenticate,
  authorize("ADMIN"),
  adController.rejectAd,
);

// Parameterized routes at the bottom
router.post(
  "/admin/:id",
  authenticate,
  authorize("ADMIN"),
  adminController.deleteRestaurantAdmin,
);
router.post("/:id", restaurantController.getRestaurantDetails);

export default router;
