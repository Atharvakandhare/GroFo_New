import express from "express";
import {
  createReturn,
  getMyReturns,
  getReturnById,
  getAllReturns,
  approveReturn,
  rejectReturn,
  inspectReturn,
  completeReturn,
  getAllRefunds,
  retryRefund,
  razorpayWebhook,
  createReturnValidation,
} from "../controllers/returnRefund.controller.js";
import { authenticate, authorize } from "../../common/middlewares/auth.middleware.js";

const router = express.Router();

// ── Razorpay Webhook (no auth — signature-verified inside controller) ─────────
// POST /api/support/webhooks/razorpay
router.post("/webhooks/razorpay", razorpayWebhook);

// All other routes require authentication
router.use(authenticate);

// ── Customer: Returns ─────────────────────────────────────────────────────────

// POST   /api/support/returns              → Initiate a return
router.post("/", createReturnValidation, createReturn);

// GET    /api/support/returns/my           → List my return requests
router.get("/my", getMyReturns);

// GET    /api/support/returns/:id          → Get return detail
router.get("/:id", getReturnById);

// ── Admin: Returns ────────────────────────────────────────────────────────────

// GET    /api/support/admin/returns              → All returns (paginated)
router.get("/admin/all", authorize("ADMIN", "OWNER"), getAllReturns);

// PATCH  /api/support/admin/returns/:id/approve  → Approve (per-item decisions)
router.patch("/admin/:id/approve", authorize("ADMIN", "OWNER"), approveReturn);

// PATCH  /api/support/admin/returns/:id/reject   → Reject entire return
router.patch("/admin/:id/reject", authorize("ADMIN", "OWNER"), rejectReturn);

// PATCH  /api/support/admin/returns/:id/inspect  → Record inspection notes
router.patch("/admin/:id/inspect", authorize("ADMIN"), inspectReturn);

// PATCH  /api/support/admin/returns/:id/complete → Complete + trigger refund
router.patch("/admin/:id/complete", authorize("ADMIN"), completeReturn);

// ── Admin: Refunds ────────────────────────────────────────────────────────────

// GET    /api/support/admin/refunds          → All refund transactions
router.get("/admin/refunds/all", authorize("ADMIN"), getAllRefunds);

// POST   /api/support/admin/refunds/:id/retry → Retry failed refund
router.post("/admin/refunds/:id/retry", authorize("ADMIN"), retryRefund);

export default router;
