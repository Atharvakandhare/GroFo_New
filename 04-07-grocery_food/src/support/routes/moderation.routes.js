import express from "express";
import {
  getModerationQueue,
  moderateReview,
  warnUser,
  suspendUser,
  banUser,
  reinstateUser,
  getModerationLogs,
  moderateReviewValidation,
  warnUserValidation,
  suspendUserValidation,
  banUserValidation,
} from "../controllers/moderation.controller.js";
import { authenticate, authorize } from "../../common/middlewares/auth.middleware.js";

const router = express.Router();

// All moderation routes require ADMIN (or EMPLOYEE for queue view)
router.use(authenticate);

// ── Review Moderation ─────────────────────────────────────────────────────────

// GET    /api/support/moderation/queue                  → Reviews pending moderation
router.get(
  "/queue",
  authorize("ADMIN", "EMPLOYEE"),
  getModerationQueue
);

// PATCH  /api/support/moderation/reviews/:id            → Approve/Reject/Flag review
router.patch(
  "/reviews/:id",
  authorize("ADMIN", "EMPLOYEE"),
  moderateReviewValidation,
  moderateReview
);

// ── User Moderation ───────────────────────────────────────────────────────────

// POST   /api/support/moderation/users/:id/warn         → Issue warning
router.post(
  "/users/:id/warn",
  authorize("ADMIN"),
  warnUserValidation,
  warnUser
);

// POST   /api/support/moderation/users/:id/suspend      → Suspend user
router.post(
  "/users/:id/suspend",
  authorize("ADMIN"),
  suspendUserValidation,
  suspendUser
);

// POST   /api/support/moderation/users/:id/ban          → Ban user (permanent)
router.post(
  "/users/:id/ban",
  authorize("ADMIN"),
  banUserValidation,
  banUser
);

// POST   /api/support/moderation/users/:id/reinstate    → Reinstate user
router.post(
  "/users/:id/reinstate",
  authorize("ADMIN"),
  reinstateUser
);

// ── Audit Logs ────────────────────────────────────────────────────────────────

// GET    /api/support/moderation/logs                   → Full audit trail
router.get(
  "/logs",
  authorize("ADMIN"),
  getModerationLogs
);

export default router;
