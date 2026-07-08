/**
 * moderation.controller.js
 * ────────────────────────
 * Admin-only HTTP layer for content moderation and user management.
 * All routes require ADMIN role (enforced in router via authorize middleware).
 *
 * Covers:
 *  - Review moderation queue (approve / reject / flag)
 *  - User moderation (warn / suspend / ban / reinstate)
 *  - Moderation audit log retrieval
 */

import { body, validationResult } from "express-validator";
import * as moderationService from "../services/moderation.service.js";

// ── Validation ────────────────────────────────────────────────────────────────

export const moderateReviewValidation = [
  body("action")
    .isIn(["APPROVED", "REJECTED", "FLAGGED"])
    .withMessage("action must be APPROVED, REJECTED, or FLAGGED."),
  body("reason").optional().isString(),
];

export const warnUserValidation = [
  body("reason").notEmpty().withMessage("A reason is required to warn a user."),
];

export const suspendUserValidation = [
  body("reason").notEmpty().withMessage("A reason is required to suspend a user."),
  body("suspendedUntil")
    .optional()
    .isISO8601()
    .withMessage("suspendedUntil must be a valid ISO 8601 date."),
];

export const banUserValidation = [
  body("reason").notEmpty().withMessage("A reason is required to ban a user."),
];

function validate(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ success: false, errors: errors.array() });
    return false;
  }
  return true;
}

// ── Review Moderation ─────────────────────────────────────────────────────────

/**
 * GET /api/support/admin/moderation/queue
 * Returns all reviews pending moderation (isApproved = null).
 */
export async function getModerationQueue(req, res, next) {
  try {
    const { page = 1, limit = 20 } = req.query;
    const result = await moderationService.getReviewModerationQueue({
      page: parseInt(page),
      limit: parseInt(limit),
    });

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        total: result.count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(result.count / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/support/admin/moderation/reviews/:id
 * Approve, reject, or flag a specific review.
 *
 * Body: { action: "APPROVED" | "REJECTED" | "FLAGGED", reason? }
 */
export async function moderateReview(req, res, next) {
  try {
    if (!validate(req, res)) return;

    const review = await moderationService.moderateReview(
      req.params.id,
      req.body.action,
      req.user.id,
      req.body.reason || null
    );

    res.json({
      success: true,
      message: `Review ${req.body.action.toLowerCase()} successfully.`,
      data: review,
    });
  } catch (err) {
    next(err);
  }
}

// ── User Moderation ───────────────────────────────────────────────────────────

/**
 * POST /api/support/admin/moderation/users/:id/warn
 * Issue a formal warning to a user.
 *
 * Body: { reason }
 */
export async function warnUser(req, res, next) {
  try {
    if (!validate(req, res)) return;

    const result = await moderationService.warnUser(
      req.params.id,
      req.user.id,
      req.body.reason
    );

    res.json({ success: true, message: "Warning issued to user.", data: result });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/support/admin/moderation/users/:id/suspend
 * Suspend a user's account temporarily or indefinitely.
 *
 * Body: { reason, suspendedUntil? }
 */
export async function suspendUser(req, res, next) {
  try {
    if (!validate(req, res)) return;

    const suspendedUntil = req.body.suspendedUntil ? new Date(req.body.suspendedUntil) : null;

    const result = await moderationService.suspendUser(
      req.params.id,
      req.user.id,
      req.body.reason,
      suspendedUntil
    );

    res.json({ success: true, message: "User suspended.", data: result });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/support/admin/moderation/users/:id/ban
 * Permanently ban a user.
 *
 * Body: { reason }
 */
export async function banUser(req, res, next) {
  try {
    if (!validate(req, res)) return;

    const result = await moderationService.banUser(
      req.params.id,
      req.user.id,
      req.body.reason
    );

    res.json({ success: true, message: "User permanently banned.", data: result });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/support/admin/moderation/users/:id/reinstate
 * Re-activate a previously suspended/banned user.
 *
 * Body: { reason }
 */
export async function reinstateUser(req, res, next) {
  try {
    const { reason } = req.body;
    if (!reason) {
      return res.status(422).json({ success: false, message: "reason is required." });
    }

    const result = await moderationService.reinstateUser(req.params.id, req.user.id, reason);
    res.json({ success: true, message: "User reinstated.", data: result });
  } catch (err) {
    next(err);
  }
}

// ── Audit Logs ────────────────────────────────────────────────────────────────

/**
 * GET /api/support/admin/moderation/logs
 * Paginated moderation audit log with optional filters.
 *
 * Query: ?targetType=USER&targetId=...&moderatorId=...&action=BANNED&page=1&limit=50
 */
export async function getModerationLogs(req, res, next) {
  try {
    const { page = 1, limit = 50, targetType, targetId, moderatorId, action } = req.query;

    const result = await moderationService.getModerationLogs({
      page: parseInt(page),
      limit: parseInt(limit),
      targetType,
      targetId,
      moderatorId,
      action,
    });

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        total: result.count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(result.count / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}
