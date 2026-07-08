import express from "express";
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
} from "../controllers/product.controller.js";
import {
  authenticate,
  authorize,
} from "../../common/middlewares/auth.middleware.js";
import {
  uploadProductImage,
  uploadFile,
} from "../../common/middlewares/image.middleware.js";
// import { uploadImage } from '../../common/middlewares/upload.middleware.js';

const router = express.Router();

// ── Public ───────────────────────────────────────────────────────────────────
router.post("/search", searchProducts); // POST  /api/products/search?q=tomato
router.post("/store/:storeId", getStoreProducts); // POST  /api/products/store/:storeId

// ── Owner (must be BEFORE /:id wildcard) ────────────────────────────────────
router.post(
  "/owner/mine",
  authenticate,
  authorize("OWNER", "ADMIN", "FARMER"),
  getMyProducts,
); // POST  /api/products/owner/mine
router.post(
  "/owner/inventory",
  authenticate,
  authorize("OWNER", "ADMIN", "FARMER"),
  getInventory,
); // POST  /api/products/owner/inventory
router.post(
  "/owner/low-stock",
  authenticate,
  authorize("OWNER", "ADMIN", "FARMER"),
  getLowStockProducts,
); // POST  /api/products/owner/low-stock
// router.post('/owner/upload-image', authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), uploadProductImage, uploadImage);
router.post(
  "/owner/bulk-upload",
  authenticate,
  authorize("OWNER", "ADMIN", "FARMER"),
  uploadFile,
  bulkUploadProducts,
);
router.post(
  "/owner/stock/:id",
  authenticate,
  authorize("OWNER", "ADMIN", "FARMER"),
  updateStock,
); // POST /api/products/owner/stock/:id
router.post(
  "/",
  authenticate,
  authorize("OWNER", "ADMIN", "FARMER"),
  addProduct,
);
router.post(
  "/:id/update",
  authenticate,
  authorize("OWNER", "ADMIN", "FARMER"),
  updateProduct,
);
router.post(
  "/:id/delete",
  authenticate,
  authorize("OWNER", "ADMIN", "FARMER"),
  deleteProduct,
);

// ── Public (wildcard last) ───────────────────────────────────────────────────
router.post("/:id", getProductById); // POST  /api/products/:id

export default router;
