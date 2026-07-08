import express from 'express';
import {
  addProduct,
  updateProduct,
  deleteProduct,
  getMyProducts,
  getStoreProducts,
  getProductById,
  searchProducts,
  updateStock,
  bulkUploadProducts,
  getLowStockProducts,
  getInventory,
  getProductByBarcode,
} from '../controllers/product.controller.js';
import { authenticate, authorize } from '../../../shared/middlewares/auth.middleware.js';
import { uploadProductImage, uploadFile } from '../../../shared/middlewares/image.middleware.js';
import { uploadImage } from '../../../controllers/upload.controller.js';

const router = express.Router();

// ── Public ───────────────────────────────────────────────────────────────────
router.get('/search',              searchProducts);                                         // GET  /api/products/search?q=tomato
router.get('/store/:storeId',      getStoreProducts);                                       // GET  /api/products/store/:storeId
router.get('/barcode/:barcode',    getProductByBarcode);                                    // GET  /api/products/barcode/:barcode

// ── Owner (must be BEFORE /:id wildcard) ────────────────────────────────────
router.get('/owner/mine',          authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), getMyProducts);         // GET  /api/products/owner/mine
router.get('/owner/inventory',     authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), getInventory);          // GET  /api/products/owner/inventory
router.get('/owner/low-stock',     authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), getLowStockProducts);   // GET  /api/products/owner/low-stock
router.post('/owner/upload-image', authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), uploadProductImage, uploadImage);
router.post('/owner/bulk-upload',  authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), uploadFile, bulkUploadProducts);
router.patch('/owner/stock/:id',   authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), updateStock);           // PATCH /api/products/owner/stock/:id
router.post('/',                   authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), addProduct);
router.patch('/:id',               authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), updateProduct);
router.delete('/:id',              authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), deleteProduct);

// ── Public (wildcard last) ───────────────────────────────────────────────────
router.get('/:id',                 getProductById);                                         // GET  /api/products/:id

export default router;
