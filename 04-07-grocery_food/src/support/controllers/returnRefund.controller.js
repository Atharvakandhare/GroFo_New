/**
 * returnRefund.controller.js
 * ──────────────────────────
 * HTTP layer for return request creation, status tracking, admin approvals,
 * refund management, and Razorpay webhook handling.
 */

import { body, validationResult } from "express-validator";
import * as returnService from "../services/return.service.js";
import * as refundService from "../services/refund.service.js";
import crypto from "crypto";

// ── Validation ────────────────────────────────────────────────────────────────

export const createReturnValidation = [
  body("orderId").isUUID().withMessage("Valid orderId is required."),
  body("reason")
    .isIn([
      "WRONG_ITEM", "DAMAGED", "EXPIRED", "CHANGE_OF_MIND",
      "QUANTITY_MISMATCH", "QUALITY_ISSUE", "NOT_AS_DESCRIBED", "MISSING_PARTS",
    ])
    .withMessage("Invalid return reason."),
  body("items").isArray({ min: 1 }).withMessage("At least one item is required."),
  body("items.*.orderItemId").isUUID().withMessage("Each item must have a valid orderItemId."),
  body("items.*.quantity").isInt({ min: 1 }).withMessage("Quantity must be at least 1."),
  body("refundMethod")
    .optional()
    .isIn(["ORIGINAL_PAYMENT", "WALLET_CREDIT", "BANK_TRANSFER"])
    .withMessage("Invalid refund method."),
];

function validate(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ success: false, errors: errors.array() });
    return false;
  }
  return true;
}

// ── Customer Routes ───────────────────────────────────────────────────────────

/**
 * POST /api/support/returns
 * Initiate a return for one or more items from a delivered order.
 */
export async function createReturn(req, res, next) {
  try {
    if (!validate(req, res)) return;

    const returnRequest = await returnService.createReturnRequest({
      userId: req.user.id,
      ...req.body,
    });

    res.status(201).json({
      success: true,
      message: "Return request submitted successfully.",
      data: returnRequest,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/support/returns/my
 * Get the authenticated customer's return requests.
 */
export async function getMyReturns(req, res, next) {
  try {
    const { page = 1, limit = 10 } = req.query;
    const result = await returnService.getMyReturns(req.user.id, {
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
 * GET /api/support/returns/:id
 * Get a single return request.
 */
export async function getReturnById(req, res, next) {
  try {
    const userId = req.user.role === "ADMIN" ? null : req.user.id;
    const returnRequest = await returnService.getReturnById(req.params.id, userId);

    if (!returnRequest) {
      return res.status(404).json({ success: false, message: "Return request not found." });
    }

    res.json({ success: true, data: returnRequest });
  } catch (err) {
    next(err);
  }
}

// ── Admin Routes ──────────────────────────────────────────────────────────────

/**
 * GET /api/support/admin/returns
 * Paginated list of all return requests.
 */
export async function getAllReturns(req, res, next) {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const result = await returnService.getAllReturns({
      page: parseInt(page),
      limit: parseInt(limit),
      status,
    });

    res.json({
      success: true,
      data: result.rows,
      pagination: { total: result.count, page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/support/admin/returns/:id/approve
 * Admin approves/rejects individual items in a return request.
 *
 * Body: {
 *   itemDecisions: [{ returnItemId, approved, rejectionReason?, approvedAmount? }],
 *   adminNote?
 * }
 */
export async function approveReturn(req, res, next) {
  try {
    const { itemDecisions, adminNote } = req.body;
    if (!Array.isArray(itemDecisions) || !itemDecisions.length) {
      return res.status(422).json({ success: false, message: "itemDecisions array is required." });
    }

    const returnRequest = await returnService.approveReturnRequest(
      req.params.id,
      req.user.id,
      itemDecisions,
      adminNote
    );

    res.json({ success: true, message: "Return decision recorded.", data: returnRequest });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/support/admin/returns/:id/reject
 * Reject an entire return request.
 */
export async function rejectReturn(req, res, next) {
  try {
    const { rejectionReason } = req.body;
    if (!rejectionReason) {
      return res.status(422).json({ success: false, message: "rejectionReason is required." });
    }

    const returnRequest = await returnService.rejectReturnRequest(
      req.params.id,
      req.user.id,
      rejectionReason
    );

    res.json({ success: true, message: "Return rejected.", data: returnRequest });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/support/admin/returns/:id/inspect
 * Record inspection results.
 */
export async function inspectReturn(req, res, next) {
  try {
    const { inspectionNote, finalRefundAmount } = req.body;
    if (!inspectionNote) {
      return res.status(422).json({ success: false, message: "inspectionNote is required." });
    }

    const returnRequest = await returnService.markReturnInspected(
      req.params.id,
      req.user.id,
      inspectionNote,
      finalRefundAmount || null
    );

    res.json({ success: true, message: "Inspection recorded.", data: returnRequest });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/support/admin/returns/:id/complete
 * Mark return complete and trigger refund.
 */
export async function completeReturn(req, res, next) {
  try {
    const { gatewayPaymentId } = req.body;
    const result = await returnService.completeReturnAndRefund(
      req.params.id,
      req.user.id,
      gatewayPaymentId || null
    );

    res.json({
      success: true,
      message: "Return completed and refund initiated.",
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

// ── Refund Admin Routes ───────────────────────────────────────────────────────

/**
 * GET /api/support/admin/refunds
 * List all refund transactions.
 */
export async function getAllRefunds(req, res, next) {
  try {
    const { page = 1, limit = 20, status, method, userId } = req.query;
    const result = await refundService.getAllRefunds({
      page: parseInt(page),
      limit: parseInt(limit),
      status,
      method,
      userId,
    });

    res.json({
      success: true,
      data: result.rows,
      pagination: { total: result.count, page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/support/admin/refunds/:id/retry
 * Retry a failed refund.
 */
export async function retryRefund(req, res, next) {
  try {
    const txn = await refundService.initiateRefund(req.params.id);
    res.json({ success: true, message: "Refund retried.", data: txn });
  } catch (err) {
    next(err);
  }
}

// ── Razorpay Webhook ──────────────────────────────────────────────────────────

/**
 * POST /api/support/webhooks/razorpay
 * Receives refund status updates from Razorpay.
 * Signature verification is done here before processing.
 */
export async function razorpayWebhook(req, res, next) {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers["x-razorpay-signature"];
    const body = JSON.stringify(req.body);

    if (webhookSecret && signature) {
      const expectedSig = crypto
        .createHmac("sha256", webhookSecret)
        .update(body)
        .digest("hex");

      if (expectedSig !== signature) {
        return res.status(401).json({ success: false, message: "Invalid webhook signature." });
      }
    }

    await refundService.handleRazorpayRefundWebhook(req.body);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}
