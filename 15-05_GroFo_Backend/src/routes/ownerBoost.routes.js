import express from 'express';
import {
  getPlans,
  getStatus,
  activatePlan,
  deactivatePlan,
  getBoostedProducts,
  updateProductBoost,
  getAnalytics,
  expirePlans,
} from '../controllers/ownerBoost.controller.js';
import { authenticate, authorize } from '../shared/middlewares/auth.middleware.js';


const router = express.Router();

// ── Public ────────────────────────────────────────────────────────────────────
router.get('/plans', getPlans);

// ── Owner (auth required) ─────────────────────────────────────────────────────
router.get('/status',                   authenticate, getStatus);
router.post('/activate',                authenticate, activatePlan);
router.post('/deactivate/:planId',      authenticate, deactivatePlan);
router.get('/products',                 authenticate, getBoostedProducts);
router.patch('/products/:productId',    authenticate, updateProductBoost);
router.get('/analytics',                authenticate, getAnalytics);

// ── Admin only ────────────────────────────────────────────────────────────────
router.post('/admin/expire', authenticate, expirePlans);

export default router;
