import express from 'express';
import { authenticate } from '../shared/middlewares/auth.middleware.js';
import {
  trackUserEvent,
  getPersonalizedRecommendations,
  getDashboardLayoutForUser,
  getUserBehaviorProfile,
  adminRecomputeProfiles,
  adminRecomputeUser,
} from '../controllers/behavior.controller.js';

const router = express.Router();

// All behavior routes require authentication
router.use(authenticate);

// ── Customer-facing ────────────────────────────────────────────────────────────
router.post('/track',               trackUserEvent);               // Log an explicit event
router.get('/recommendations',      getPersonalizedRecommendations); // Get personalized products
router.get('/dashboard-layout',     getDashboardLayoutForUser);    // Get dynamic section ordering
router.get('/profile',              getUserBehaviorProfile);       // View raw behavior profile

// ── Admin-only ─────────────────────────────────────────────────────────────────
router.post('/admin/recompute',              adminRecomputeProfiles); // Trigger full batch recompute
router.post('/admin/recompute/:userId',      adminRecomputeUser);    // Recompute single user

export default router;
