import express from 'express';
import {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  sendOtp,
  verifyOtp,
  registerNewUser,
  getDevToken,
  driverLogin,
} from '../controllers/auth.controller.js';
import { authenticate, authorize } from '../shared/middlewares/auth.middleware.js';

const router = express.Router();

// ── Public routes ─────────────────────────────────────────────────────────────
router.post('/register',      register);
router.post('/register-new',  registerNewUser);
router.post('/login',         login);
router.post('/driver-login',  driverLogin);
router.post('/send-otp',      sendOtp);
router.post('/verify-otp',    verifyOtp);
router.post('/dev-token',     getDevToken);

// ── Authenticated routes ──────────────────────────────────────────────────────
router.get('/me',            authenticate, getMe);
router.patch('/profile',     authenticate, updateProfile);
router.patch('/password',    authenticate, changePassword);

// ── Example role-guarded routes (for use in other route files) ────────────────
// router.get('/admin-only',  authenticate, authorize('ADMIN'), handler);
// router.get('/owner-panel', authenticate, authorize('ADMIN', 'OWNER'), handler);
// router.get('/deliveries',  authenticate, authorize('DRIVER'), handler);

export default router;
