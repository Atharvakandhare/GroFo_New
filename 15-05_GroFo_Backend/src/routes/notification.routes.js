/**
 * notification.routes.js
 * Mounted at: /api/notifications
 */

import express from 'express';
import {
  registerToken,
  getPreferences,
  updatePreferences,
  getHistory,
  markRead,
  markAllRead,
  sendOffer,
  sendPriceChangeAlert,
  sendStockBackAlert,
} from '../controllers/notification.controller.js';
import { triggerTestNotification } from '../controllers/notificationTest.controller.js';
import { authenticate, authorize } from '../shared/middlewares/auth.middleware.js';

const router = express.Router();

// All notification routes require a valid JWT
router.use(authenticate);

// ── Token registration ─────────────────────────────────────────────────────────
router.post('/token', registerToken);                        // POST   /api/notifications/token

// ── Preferences ───────────────────────────────────────────────────────────────
router.get('/preferences', getPreferences);                  // GET    /api/notifications/preferences
router.patch('/preferences', updatePreferences);             // PATCH  /api/notifications/preferences

// ── Inbox / History ───────────────────────────────────────────────────────────
router.get('/history', getHistory);                          // GET    /api/notifications/history
router.patch('/read-all', markAllRead);                      // PATCH  /api/notifications/read-all   ← must be BEFORE /:id/read
router.patch('/:id/read', markRead);                         // PATCH  /api/notifications/:id/read

// ── Owner / Admin broadcasts ──────────────────────────────────────────────────
router.post('/offer', authorize('OWNER', 'ADMIN'), sendOffer);            // POST /api/notifications/offer
router.post('/price-change', authorize('OWNER', 'ADMIN'), sendPriceChangeAlert); // POST /api/notifications/price-change
router.post('/stock-back', authorize('OWNER', 'ADMIN'), sendStockBackAlert);   // POST /api/notifications/stock-back

// ── Dev / QA: manual trigger (any authenticated user) ─────────────────────────
router.post('/test/trigger', triggerTestNotification);  // POST /api/notifications/test/trigger

export default router;
