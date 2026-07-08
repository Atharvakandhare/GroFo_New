import express from 'express';
import {
  getWallet,
  getHistory,
  previewRedeem,
  getTiers,
  getReferralCode,
  getAdminConfig,
  updateAdminConfig,
  runExpiry,
  adminAdjust,
} from '../controllers/loyalty.controller.js';
import { authenticate, authorize } from '../shared/middlewares/auth.middleware.js';


const router = express.Router();

// ── Public ────────────────────────────────────────────────────────────────────
// Tier definitions (no auth needed — shown on landing pages too)
router.get('/tiers', getTiers);

// ── Customer (auth required) ──────────────────────────────────────────────────
router.get('/wallet',        authenticate, getWallet);
router.get('/history',       authenticate, getHistory);
router.post('/redeem/preview', authenticate, previewRedeem);
router.get('/referral-code', authenticate, getReferralCode);

// ── Admin only ────────────────────────────────────────────────────────────────
router.get('/admin/config',    authenticate, getAdminConfig);
router.patch('/admin/config',  authenticate, updateAdminConfig);
router.post('/admin/expire',   authenticate, runExpiry);
router.post('/admin/adjust',   authenticate, adminAdjust);

export default router;
