import express from 'express';
import {
  registerStore,
  getMyStore,
  updateStore,
  getAllStores,
  getStoreById,
  toggleStoreApproval,
  getAllAdminStores,
} from '../controllers/store.controller.js';
import { authenticate, authorize } from '../../../shared/middlewares/auth.middleware.js';
import { uploadStoreImage } from '../../../shared/middlewares/image.middleware.js';
import { uploadImage } from '../../../controllers/upload.controller.js';

const router = express.Router();

// ── Public ─────────────────────────────────────────────────────────────────────
router.get('/',          getAllStores);
router.get('/:id',       getStoreById);

// ── Owner ──────────────────────────────────────────────────────────────────────
router.post('/register',    authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), registerStore);
router.get('/me/store',     authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), getMyStore);
router.patch('/me/store',   authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), updateStore);
router.post('/owner/upload-logo', authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), uploadStoreImage, uploadImage);

// ── Admin ──────────────────────────────────────────────────────────────────────
router.get('/admin/list',      authenticate, authorize('ADMIN'), getAllAdminStores);
router.patch('/:id/approval', authenticate, authorize('ADMIN'), toggleStoreApproval);

export default router;
