import express from "express";
import {
  createExchange,
  getExchangeById,
  approveExchange,
  rejectExchange,
  markReplacementOrdered,
  completeExchange,
  createExchangeValidation,
} from "../controllers/exchange.controller.js";
import { authenticate, authorize } from "../../common/middlewares/auth.middleware.js";

const router = express.Router();

router.use(authenticate);

// ── Customer ──────────────────────────────────────────────────────────────────

// POST   /api/support/exchanges            → Initiate an exchange
router.post("/", createExchangeValidation, createExchange);

// GET    /api/support/exchanges/:id        → Get exchange detail
router.get("/:id", getExchangeById);

// ── Admin ─────────────────────────────────────────────────────────────────────

// PATCH  /api/support/admin/exchanges/:id/approve              → Approve exchange
router.patch("/admin/:id/approve", authorize("ADMIN"), approveExchange);

// PATCH  /api/support/admin/exchanges/:id/reject               → Reject exchange
router.patch("/admin/:id/reject", authorize("ADMIN"), rejectExchange);

// PATCH  /api/support/admin/exchanges/:id/replacement-ordered  → Link new order
router.patch("/admin/:id/replacement-ordered", authorize("ADMIN"), markReplacementOrdered);

// PATCH  /api/support/admin/exchanges/:id/complete             → Mark complete
router.patch("/admin/:id/complete", authorize("ADMIN"), completeExchange);

export default router;
