import express from 'express';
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
} from '../controllers/order.controller.js';
import { authenticate, authorize } from '../../../shared/middlewares/auth.middleware.js';

const router = express.Router();

// All order routes require authentication
router.use(authenticate);

// ── Customer ──────────────────────────────────────────────────────────────────
router.post('/',                         placeOrder);                          // POST   /api/orders
router.get('/my',                        getMyOrders);                         // GET    /api/orders/my
router.get('/history',                   getMyOrders);                         // GET    /api/orders/history (Alias)
router.get('/active',                    getActiveOrders);                     // GET    /api/orders/active
router.patch('/:id/cancel',              cancelOrder);                         // PATCH  /api/orders/:id/cancel

// ── Shared (Customer + Owner) ─────────────────────────────────────────────────
router.get('/:id',                       getOrderById);                        // GET    /api/orders/:id

// ── Owner ──────────────────────────────────────────────────────────────────────
router.get('/store/all',                 authorize('OWNER', 'ADMIN'), getStoreOrders);        // GET    /api/orders/store/all
router.get('/store/sla-breached',        authorize('OWNER', 'ADMIN'), getSlaBreachedOrders);  // GET    /api/orders/store/sla-breached
router.post('/:id/accept',               authorize('OWNER', 'ADMIN'), acceptOrder);           // POST   /api/orders/:id/accept
router.post('/:id/reject',               authorize('OWNER', 'ADMIN'), rejectOrder);           // POST   /api/orders/:id/reject
router.patch('/:id/status',              authorize('OWNER', 'ADMIN'), updateOrderStatus);     // PATCH  /api/orders/:id/status

// ── Restaurant Dashboard Compatibility ─────────────────────────────────────────
router.post('/restaurant-orders',        authorize('OWNER', 'ADMIN'), getRestaurantOrders);   // POST   /api/orders/restaurant-orders
router.post('/update-status',            authorize('OWNER', 'ADMIN'), updateRestaurantOrderStatus); // POST /api/orders/update-status

// ── Compatibility (Main App) ───────────────────────────────────────────────────
router.post('/details',                  getOrderDetails);        // POST   /api/orders/details

export default router;
