/**
 * exchange.controller.js
 * ──────────────────────
 * HTTP layer for exchange request lifecycle:
 * customer creates → admin approves/rejects → replacement linked → completed.
 */

import { body, validationResult } from "express-validator";
import * as exchangeService from "../services/exchange.service.js";

// ── Validation ────────────────────────────────────────────────────────────────

export const createExchangeValidation = [
  body("orderId").isUUID().withMessage("Valid orderId is required."),
  body("orderItemId").isUUID().withMessage("Valid orderItemId is required."),
  body("reason")
    .isIn(["WRONG_SIZE", "WRONG_VARIANT", "DAMAGED", "DEFECTIVE", "NOT_AS_DESCRIBED"])
    .withMessage("Invalid exchange reason."),
  body("replacementQuantity")
    .optional()
    .isInt({ min: 1 })
    .withMessage("replacementQuantity must be at least 1."),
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
 * POST /api/support/exchanges
 * Customer initiates an exchange request for a delivered order item.
 */
export async function createExchange(req, res, next) {
  try {
    if (!validate(req, res)) return;

    const exchange = await exchangeService.createExchangeRequest({
      userId: req.user.id,
      ...req.body,
    });

    res.status(201).json({
      success: true,
      message: "Exchange request submitted. Our team will review it shortly.",
      data: exchange,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/support/exchanges/:id
 * Get exchange request detail (customer sees own; admin sees all).
 */
export async function getExchangeById(req, res, next) {
  try {
    const userId = req.user.role === "ADMIN" ? null : req.user.id;
    const exchange = await exchangeService.getExchangeById(req.params.id, userId);

    if (!exchange) {
      return res.status(404).json({ success: false, message: "Exchange request not found." });
    }

    res.json({ success: true, data: exchange });
  } catch (err) {
    next(err);
  }
}

// ── Admin Routes ──────────────────────────────────────────────────────────────

/**
 * PATCH /api/support/admin/exchanges/:id/approve
 * Admin approves the exchange — auto-creates a linked return for item pickup.
 */
export async function approveExchange(req, res, next) {
  try {
    const { adminNote } = req.body;
    const exchange = await exchangeService.approveExchange(req.params.id, req.user.id, adminNote);
    res.json({ success: true, message: "Exchange approved.", data: exchange });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/support/admin/exchanges/:id/reject
 * Admin rejects the exchange request.
 */
export async function rejectExchange(req, res, next) {
  try {
    const { rejectionReason } = req.body;
    if (!rejectionReason) {
      return res.status(422).json({ success: false, message: "rejectionReason is required." });
    }

    const exchange = await exchangeService.rejectExchange(req.params.id, req.user.id, rejectionReason);
    res.json({ success: true, message: "Exchange rejected.", data: exchange });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/support/admin/exchanges/:id/replacement-ordered
 * Admin links the newly placed replacement order.
 *
 * Body: { newOrderId }
 */
export async function markReplacementOrdered(req, res, next) {
  try {
    const { newOrderId } = req.body;
    if (!newOrderId) {
      return res.status(422).json({ success: false, message: "newOrderId is required." });
    }

    const exchange = await exchangeService.markReplacementOrdered(
      req.params.id,
      newOrderId,
      req.user.id
    );
    res.json({ success: true, message: "Replacement order linked.", data: exchange });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/support/admin/exchanges/:id/complete
 * Mark the exchange as fully completed.
 */
export async function completeExchange(req, res, next) {
  try {
    const exchange = await exchangeService.completeExchange(req.params.id, req.user.id);
    res.json({ success: true, message: "Exchange completed.", data: exchange });
  } catch (err) {
    next(err);
  }
}
