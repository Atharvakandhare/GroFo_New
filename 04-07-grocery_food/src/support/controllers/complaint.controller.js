/**
 * complaint.controller.js
 * ───────────────────────
 * Handles HTTP layer for complaint creation, messaging, status updates,
 * and customer satisfaction rating. Delegates all logic to complaint.service.js.
 */

import { body, query, validationResult } from "express-validator";
import * as complaintService from "../services/complaint.service.js";

// ── Validation Rules ─────────────────────────────────────────────────────────

export const createComplaintValidation = [
  body("category")
    .isIn([
      "WRONG_ITEM", "MISSING_ITEM", "DAMAGED_ITEM", "LATE_DELIVERY",
      "NOT_DELIVERED", "PAYMENT_ISSUE", "RUDE_BEHAVIOR", "FOOD_QUALITY",
      "EXPIRED_PRODUCT", "QUANTITY_MISMATCH", "PACKAGING_ISSUE", "APP_ISSUE", "OTHER",
    ])
    .withMessage("Invalid complaint category."),
  body("subject").notEmpty().isLength({ max: 200 }).withMessage("Subject is required (max 200 chars)."),
  body("description").notEmpty().withMessage("Description is required."),
  body("orderId").optional().isUUID().withMessage("orderId must be a valid UUID."),
  body("orderItemId").optional().isUUID().withMessage("orderItemId must be a valid UUID."),
];

export const addMessageValidation = [
  body("message").notEmpty().withMessage("Message cannot be empty."),
];

export const rateComplaintValidation = [
  body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be between 1 and 5."),
  body("comment").optional().isString(),
];

// ── Helper ────────────────────────────────────────────────────────────────────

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
 * POST /api/support/complaints
 * Raise a new complaint.
 */
export async function createComplaint(req, res, next) {
  try {
    if (!validate(req, res)) return;

    const complaint = await complaintService.createComplaint({
      userId: req.user.id,
      ...req.body,
    });

    res.status(201).json({
      success: true,
      message: "Complaint raised successfully.",
      data: complaint,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/support/complaints/my
 * Get all complaints filed by the authenticated customer.
 */
export async function getMyComplaints(req, res, next) {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const result = await complaintService.getMyComplaints(req.user.id, {
      page: parseInt(page),
      limit: parseInt(limit),
      status,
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
 * GET /api/support/complaints/:id
 * Get complaint detail (customer sees only their own; admin sees all).
 */
export async function getComplaintById(req, res, next) {
  try {
    const userId = req.user.role === "ADMIN" ? null : req.user.id;
    const complaint = await complaintService.getComplaintById(req.params.id, userId);

    if (!complaint) {
      return res.status(404).json({ success: false, message: "Complaint not found." });
    }

    res.json({ success: true, data: complaint });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/support/complaints/:id/messages
 * Add a message to the complaint thread.
 */
export async function addMessage(req, res, next) {
  try {
    if (!validate(req, res)) return;

    const senderRole = ["ADMIN", "EMPLOYEE"].includes(req.user.role) ? "AGENT" : "CUSTOMER";
    const isInternal = req.body.isInternal === true && senderRole !== "CUSTOMER";

    const msg = await complaintService.addComplaintMessage(
      req.params.id,
      req.user.id,
      senderRole,
      req.body.message,
      { isInternal, attachments: req.body.attachments || [] }
    );

    res.status(201).json({ success: true, message: "Message sent.", data: msg });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/support/complaints/:id/rate
 * Customer rates the resolution after complaint is RESOLVED/CLOSED.
 */
export async function rateResolution(req, res, next) {
  try {
    if (!validate(req, res)) return;

    const complaint = await complaintService.rateComplaintResolution(
      req.params.id,
      req.user.id,
      req.body.rating,
      req.body.comment
    );

    res.json({ success: true, message: "Thank you for your feedback!", data: complaint });
  } catch (err) {
    next(err);
  }
}

// ── Admin Routes ──────────────────────────────────────────────────────────────

/**
 * GET /api/support/admin/complaints
 * Paginated list of all complaints with filters.
 */
export async function getAllComplaints(req, res, next) {
  try {
    const { page = 1, limit = 20, status, priority, category, assignedTo } = req.query;
    const result = await complaintService.getAllComplaints({
      page: parseInt(page),
      limit: parseInt(limit),
      status,
      priority,
      category,
      assignedTo,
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
 * PATCH /api/support/admin/complaints/:id/status
 * Update complaint status with optional resolution details.
 */
export async function updateComplaintStatus(req, res, next) {
  try {
    const { status, resolution, resolutionType, internalNote } = req.body;
    if (!status) return res.status(422).json({ success: false, message: "status is required." });

    const complaint = await complaintService.updateComplaintStatus(
      req.params.id,
      status,
      req.user.id,
      { resolution, resolutionType, internalNote }
    );

    res.json({ success: true, message: "Complaint status updated.", data: complaint });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/support/admin/complaints/:id/assign
 * Assign complaint to a support agent.
 */
export async function assignComplaint(req, res, next) {
  try {
    const { agentId } = req.body;
    if (!agentId) return res.status(422).json({ success: false, message: "agentId is required." });

    const complaint = await complaintService.assignComplaint(req.params.id, agentId, req.user.id);
    res.json({ success: true, message: "Complaint assigned.", data: complaint });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/support/admin/complaints/:id/escalate
 * Escalate a complaint to CRITICAL/HIGH.
 */
export async function escalateComplaint(req, res, next) {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(422).json({ success: false, message: "reason is required." });

    const complaint = await complaintService.escalateComplaint(req.params.id, reason, req.user.id);
    res.json({ success: true, message: "Complaint escalated.", data: complaint });
  } catch (err) {
    next(err);
  }
}
