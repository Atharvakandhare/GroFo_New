import express from "express";
import {
  registerStore,
  getMyStore,
  updateStore,
  getAllStores,
  getStoreById,
  toggleStoreApproval,
  getAllAdminStores,
} from "../controllers/store.controller.js";
import {
  authenticate,
  authorize,
} from "../../common/middlewares/auth.middleware.js";
// import { uploadStoreImage } from '../middlewares/grocery.validation.middleware.js';
// import { uploadImage } from "../../common/middlewares/auth.middleware.js";

const router = express.Router();

// ── Public ─────────────────────────────────────────────────────────────────────
router.post("/", getAllStores);

// ── Owner ──────────────────────────────────────────────────────────────────────
router.post(
  "/register",
  authenticate,
  authorize("OWNER", "ADMIN", "FARMER"),
  registerStore,
);
router.post(
  "/me/store",
  authenticate,
  authorize("OWNER", "ADMIN", "FARMER"),
  getMyStore,
);
router.post(
  "/me/store/update",
  authenticate,
  authorize("OWNER", "ADMIN", "FARMER"),
  updateStore,
);
// router.post('/owner/upload-logo', authenticate, authorize('OWNER', 'ADMIN', 'FARMER'), uploadStoreImage, uploadImage);

// ── Admin ──────────────────────────────────────────────────────────────────────
router.post("/admin/list", authenticate, authorize("ADMIN"), getAllAdminStores);
router.post(
  "/:id/approval",
  authenticate,
  authorize("ADMIN"),
  toggleStoreApproval,
);
router.post("/:id", getStoreById);

export default router;
