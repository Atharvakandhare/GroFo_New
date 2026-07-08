import express from "express";
const router = express.Router();
import * as restaurantOwnerController from "../controllers/restaurantOwnerController.js";
import * as couponController from "../controllers/couponController.js";
import * as analyticsController from "../controllers/analyticsController.js";
import * as adController from "../controllers/adController.js";
import * as staffController from "../controllers/staffController.js";
import {
  authenticate,
  authorize,
  verifyRestaurantOwnership,
} from "../../common/middlewares/auth.middleware.js";
import {
  uploadRestaurant,
  uploadDish,
} from "../../common/middlewares/image.middleware.js";

// All owner routes require OWNER, ADMIN, or STAFF role
// Note: STAFF access is further restricted per-route via verifyRestaurantOwnership
router.use(authenticate);
router.use(authorize(["OWNER", "ADMIN", "STAFF"]));

router.post("/profile", restaurantOwnerController.getProfile);
router.post(
  "/profile/add",
  uploadRestaurant.single("coverImage"),
  restaurantOwnerController.createProfile,
);
router.post(
  "/profile/update",
  uploadRestaurant.single("coverImage"),
  restaurantOwnerController.updateProfile,
);
router.post("/status", restaurantOwnerController.updateStatus);

router.post(
  "/categories/toggle-status",
  restaurantOwnerController.toggleCategory,
);
router.post(
  "/categories/:restaurantId",
  verifyRestaurantOwnership,
  restaurantOwnerController.getCategories,
);
router.post(
  "/categories",
  verifyRestaurantOwnership,
  restaurantOwnerController.upsertCategory,
);
router.post("/categories/:id/delete", restaurantOwnerController.deleteCategory);

router.post(
  "/menu/:restaurantId",
  verifyRestaurantOwnership,
  restaurantOwnerController.getFullMenu,
);
router.post(
  "/dishes",
  uploadDish.any(),
  verifyRestaurantOwnership,
  restaurantOwnerController.upsertDish,
);
router.post("/dishes/:id/availability", restaurantOwnerController.toggleDish);
router.post(
  "/dishes/:id/schedule",
  verifyRestaurantOwnership,
  restaurantOwnerController.updateDishSchedule,
);
router.post("/dishes/:id", restaurantOwnerController.deleteDish);

router.post(
  "/schedules/:restaurantId",
  verifyRestaurantOwnership,
  restaurantOwnerController.getSchedules,
);
router.post(
  "/schedules",
  verifyRestaurantOwnership,
  restaurantOwnerController.upsertSchedule,
);
router.post("/schedules/:id/delete", restaurantOwnerController.deleteSchedule);

router.post(
  "/audit-logs/:restaurantId",
  verifyRestaurantOwnership,
  restaurantOwnerController.getAuditLogs,
);

// AI & Search Features
router.post("/image-search", restaurantOwnerController.imageSearch);
router.post("/google-search", restaurantOwnerController.googleSearch);
router.post(
  "/generate-description",
  restaurantOwnerController.generateDescription,
);

// Coupon Management
router.post(
  "/coupons/toggle",
  verifyRestaurantOwnership,
  couponController.toggleCoupon,
);
router.post(
  "/coupons/:restaurantId",
  verifyRestaurantOwnership,
  couponController.getCoupons,
);
router.post(
  "/coupons",
  verifyRestaurantOwnership,
  couponController.upsertCoupon,
);
router.post(
  "/coupons/:id/delete",
  verifyRestaurantOwnership,
  couponController.deleteCoupon,
);

// Analytics
router.post("/analytics", analyticsController.getAnalytics);

// Ad Management (Owner)
router.post("/ads/wallet/topup", adController.topUpWallet);
router.post(
  "/ads/wallet/:restaurantId",
  verifyRestaurantOwnership,
  adController.getWallet,
);
router.post(
  "/ads/analytics/:restaurantId",
  verifyRestaurantOwnership,
  adController.getAdAnalytics,
);
router.post("/ads/cancel", verifyRestaurantOwnership, adController.cancelAd);
router.post(
  "/ads/:restaurantId",
  verifyRestaurantOwnership,
  adController.getMyAds,
);
router.post("/ads", adController.submitAdRequest);
router.post("/ads/:adId/track", adController.trackAdEvent);

// Staff Management (Owner / ADMIN only)
router.post(
  "/staff/:restaurantId",
  verifyRestaurantOwnership,
  staffController.getStaff,
);
router.post("/staff", verifyRestaurantOwnership, staffController.inviteStaff);
router.post(
  "/staff/:staffId/permissions",
  staffController.updateStaffPermissions,
);
router.post("/staff/:staffId/toggle", staffController.toggleStaffStatus);
router.post("/staff/:staffId/delete", staffController.removeStaff);

export default router;
