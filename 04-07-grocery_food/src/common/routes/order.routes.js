import express from "express";
import {
  placeOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  updateOrderStatus,
  getStoreOrders,
  getRestaurantOrders,
  updateRestaurantOrderStatus,
  acceptOrder,
  rejectOrder,
  getSlaBreachedOrders,
  getActiveOrders,
  getOrderDetails,
} from "../controllers/order.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";

const router = express.Router();

// All order routes require authentication
router.use(authenticate);

// ── Customer ──────────────────────────────────────────────────────────────────
router.post("/", placeOrder); // POST   /api/orders
router.post("/my", getMyOrders); // POST    /api/orders/my
router.post("/history", getMyOrders); // POST    /api/orders/history (Alias)
router.post("/active", getActiveOrders); // POST    /api/orders/active

// ── Owner ──────────────────────────────────────────────────────────────────────
router.post("/store/all", authorize("OWNER", "ADMIN"), getStoreOrders); // POST    /api/orders/store/all
router.post(
  "/store/sla-breached",
  authorize("OWNER", "ADMIN"),
  getSlaBreachedOrders,
); // POST    /api/orders/store/sla-breached

// ── Restaurant Dashboard Compatibility ─────────────────────────────────────────
import { verifyRestaurantOwnership } from "../middlewares/auth.middleware.js";

// Note: We use verifyRestaurantOwnership which expects restaurantId in body/query/params
router.post(
  "/restaurant-orders",
  authorize(["OWNER", "ADMIN", "STAFF"]),
  verifyRestaurantOwnership,
  getRestaurantOrders,
); // POST   /api/orders/restaurant-orders
router.post(
  "/update-status",
  authorize(["OWNER", "ADMIN", "STAFF"]),
  verifyRestaurantOwnership,
  updateRestaurantOrderStatus,
); // POST /api/orders/update-status

// ── Compatibility (Main App) ───────────────────────────────────────────────────
router.post("/details", getOrderDetails); // POST   /api/orders/details

// ── Parameterized Routes (Must be last to prevent shadowing) ──────────────────
router.post("/:id/cancel", cancelOrder); // POST  /api/orders/:id/cancel
router.post("/:id/accept", authorize("OWNER", "ADMIN"), acceptOrder); // POST   /api/orders/:id/accept
router.post("/:id/reject", authorize("OWNER", "ADMIN"), rejectOrder); // POST   /api/orders/:id/reject
router.post("/:id/status", authorize("OWNER", "ADMIN"), updateOrderStatus); // POST  /api/orders/:id/status
router.post("/:id", getOrderById); // POST    /api/orders/:id

export default router;
