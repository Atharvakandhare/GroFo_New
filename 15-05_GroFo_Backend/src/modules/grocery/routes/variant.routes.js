import express from 'express';
import {
  addVariant,
  updateVariant,
  deleteVariant,
  getProductVariants,
  updateVariantStock,
} from '../controllers/variant.controller.js';
import { authenticate, authorize } from '../../../shared/middlewares/auth.middleware.js';

const router = express.Router({ mergeParams: true });  // mergeParams for :productId

// ── Public ───────────────────────────────────────────────────────────────────
router.get('/:productId',                    getProductVariants);              // GET  /api/variants/:productId

// ── Owner ────────────────────────────────────────────────────────────────────
router.post('/:productId',                   authenticate, authorize('OWNER', 'ADMIN'), addVariant);        // POST /api/variants/:productId
router.patch('/:productId/:variantId',       authenticate, authorize('OWNER', 'ADMIN'), updateVariant);    // PATCH /api/variants/:productId/:variantId
router.delete('/:productId/:variantId',      authenticate, authorize('OWNER', 'ADMIN'), deleteVariant);    // DELETE /api/variants/:productId/:variantId
router.patch('/:productId/:variantId/stock', authenticate, authorize('OWNER', 'ADMIN'), updateVariantStock); // PATCH /api/variants/:productId/:variantId/stock

export default router;
