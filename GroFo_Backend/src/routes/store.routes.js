import express from 'express';
import {
  registerStore,
  getMyStore,
  updateStore,
  getAllStores,
  getStoreById,
  toggleStoreApproval,
  getAllAdminStores,
  uploadStoreLogo,
} from '../controllers/store.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { uploadStoreImage } from '../middlewares/image.middleware.js';

const router = express.Router();

// ── Public ─────────────────────────────────────────────────────────────────────
router.get('/',          getAllStores);
router.get('/:id',       getStoreById);

// ── Owner / Farmer ─────────────────────────────────────────────────────────────
router.post('/register',    authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), registerStore);
router.get('/me/store',     authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), getMyStore);
router.patch('/me/store',   authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), updateStore);
router.post('/owner/upload-logo', authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), uploadStoreImage, uploadStoreLogo);

// ── Admin ──────────────────────────────────────────────────────────────────────
router.get('/admin/list',      authenticate, authorize('ADMIN'), getAllAdminStores);
router.patch('/:id/approval', authenticate, authorize('ADMIN'), toggleStoreApproval);

export default router;
