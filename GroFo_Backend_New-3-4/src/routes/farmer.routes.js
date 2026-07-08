import express from 'express';
import { 
    addFarmProduct, 
    getMyFarmProducts, 
    getMyFarmOrders,
    updateFarmProduct,
    deleteFarmProduct,
    addFarmProductVariant,
    getFarmProductVariants,
    updateFarmProductVariant,
    deleteFarmProductVariant
} from '../controllers/farmer.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { uploadProductImage } from '../middlewares/image.middleware.js';
import { uploadImage } from '../controllers/product.controller.js';

const router = express.Router();

// All routes require authentication and FARMER or ADMIN role
router.use(authenticate, authorize('FARMER', 'ADMIN'));

// ── Products ──────────────────────────────────────────────────────────────────
router.post('/products',                     addFarmProduct);
router.get('/products/mine',                 getMyFarmProducts);
router.patch('/products/:id',                updateFarmProduct);
router.delete('/products/:id',               deleteFarmProduct);
router.post('/products/upload-image',        uploadProductImage, uploadImage);

// ── Variants ──────────────────────────────────────────────────────────────────
router.get('/products/:productId/variants',             getFarmProductVariants);
router.post('/products/:productId/variants',            addFarmProductVariant);
router.patch('/products/:productId/variants/:variantId', updateFarmProductVariant);
router.delete('/products/:productId/variants/:variantId', deleteFarmProductVariant);

// ── Orders ────────────────────────────────────────────────────────────────────
router.get('/orders/mine',                   getMyFarmOrders);

export default router;
