import express from "express";
import {
  addVariant,
  updateVariant,
  deleteVariant,
  getProductVariants,
  updateVariantStock,
} from "../controllers/variant.controller.js";
import {
  authenticate,
  authorize,
} from "../../common/middlewares/auth.middleware.js";

const router = express.Router({ mergeParams: true }); // mergeParams for :productId

// ── Public ───────────────────────────────────────────────────────────────────
router.post("/:productId", getProductVariants); // POST  /api/variants/:productId

// ── Owner ────────────────────────────────────────────────────────────────────
// Important: Place more specific routes BEFORE generic parameters to prevent shadowing
router.post(
  "/:productId/add",
  authenticate,
  authorize("OWNER", "ADMIN"),
  addVariant,
); // POST /api/variants/:productId/add
router.post(
  "/:productId/:variantId/update",
  authenticate,
  authorize("OWNER", "ADMIN"),
  updateVariant,
); // POST /api/variants/:productId/:variantId/update
router.post(
  "/:productId/:variantId/delete",
  authenticate,
  authorize("OWNER", "ADMIN"),
  deleteVariant,
); // POST /api/variants/:productId/:variantId/delete
router.post(
  "/:productId/:variantId/stock",
  authenticate,
  authorize("OWNER", "ADMIN"),
  updateVariantStock,
); // POST /api/variants/:productId/:variantId/stock

export default router;
