import express from 'express';
import {
  placeOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  updateOrderStatus,
  getStoreOrders,
  acceptOrder,
  rejectOrder,
  getSlaBreachedOrders,
} from '../controllers/order.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';

const router = express.Router();

// All order routes require authentication
router.use(authenticate);

// ── Customer ──────────────────────────────────────────────────────────────────
router.post('/',                         placeOrder);                          // POST   /api/orders
router.get('/my',                        getMyOrders);                         // GET    /api/orders/my
router.patch('/:id/cancel',              cancelOrder);                         // PATCH  /api/orders/:id/cancel

// ── Shared (Customer + Owner) ─────────────────────────────────────────────────
router.get('/:id',                       getOrderById);                        // GET    /api/orders/:id

// ── Owner ──────────────────────────────────────────────────────────────────────
router.get('/store/all',                 authorize('OWNER', 'ADMIN'), getStoreOrders);        // GET    /api/orders/store/all
router.get('/store/sla-breached',        authorize('OWNER', 'ADMIN'), getSlaBreachedOrders);  // GET    /api/orders/store/sla-breached
router.post('/:id/accept',               authorize('OWNER', 'ADMIN'), acceptOrder);           // POST   /api/orders/:id/accept
router.post('/:id/reject',               authorize('OWNER', 'ADMIN'), rejectOrder);           // POST   /api/orders/:id/reject
router.patch('/:id/status',              authorize('OWNER', 'ADMIN'), updateOrderStatus);     // PATCH  /api/orders/:id/status

export default router;
