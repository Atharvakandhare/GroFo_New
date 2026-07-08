/**
 * complaint.service.js
 * ────────────────────
 * Business logic for complaint (support ticket) lifecycle management.
 * Controllers call these; this layer owns DB writes and notifications.
 */

import { Op } from "sequelize";
import { Complaint, ComplaintMessage, ModerationLog } from "../models/index.js";
import { User } from "../../common/models/index.js";
import {
  computeSlaDeadline,
  getPriorityForCategory,
  validateStatusTransition,
} from "./policy.service.js";
import {
  notifyComplaintCreated,
  notifyComplaintStatusChanged,
  notifyComplaintMessage,
  notifyComplaintEscalated,
} from "./notification.service.js";

// ── Create ────────────────────────────────────────────────────────────────────

/**
 * Create a new support complaint.
 * Auto-assigns priority and SLA deadline based on category.
 *
 * @param {object} data - { userId, orderId?, orderItemId?, category, subject, description, evidence?, channel? }
 * @returns {Complaint}
 */
export async function createComplaint(data) {
  const {
    userId,
    orderId = null,
    orderItemId = null,
    category,
    subject,
    description,
    evidence = [],
    channel = "APP",
  } = data;

  const priority = getPriorityForCategory(category);
  const slaDeadline = computeSlaDeadline(priority);

  const complaint = await Complaint.create({
    userId,
    orderId,
    orderItemId,
    category,
    subject,
    description,
    evidence,
    channel,
    priority,
    slaDeadline,
    status: "OPEN",
  });

  // Add an automatic first message (bot welcome message)
  await ComplaintMessage.create({
    complaintId: complaint.id,
    senderId: null,
    senderRole: "BOT",
    message: `Thank you for contacting support. Your ticket ${complaint.ticketNumber} has been created with ${priority} priority. Expected response time: ${getSlaDescription(priority)}.`,
    isInternal: false,
  });

  notifyComplaintCreated(complaint);
  return complaint;
}

// ── Fetch ─────────────────────────────────────────────────────────────────────

export async function getComplaintById(complaintId, userId = null) {
  const where = { id: complaintId };
  if (userId) where.userId = userId; // Customers can only see their own

  return Complaint.findOne({
    where,
    include: [
      {
        model: ComplaintMessage,
        as: "messages",
        where: userId ? { isInternal: false } : {}, // Hide internal notes from customers
        required: false,
        include: [{ model: User, as: "sender", attributes: ["id", "name", "role"] }],
      },
    ],
    order: [[{ model: ComplaintMessage, as: "messages" }, "createdAt", "ASC"]],
  });
}

export async function getMyComplaints(userId, { page = 1, limit = 10, status } = {}) {
  const where = { userId };
  if (status) where.status = status;

  const offset = (page - 1) * limit;
  return Complaint.findAndCountAll({
    where,
    order: [["createdAt", "DESC"]],
    limit,
    offset,
  });
}

export async function getAllComplaints({ page = 1, limit = 20, status, priority, category, assignedTo } = {}) {
  const where = {};
  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (category) where.category = category;
  if (assignedTo) where.assignedTo = assignedTo;

  const offset = (page - 1) * limit;
  return Complaint.findAndCountAll({
    where,
    include: [{ model: User, as: "user", attributes: ["id", "name", "email", "phone"] }],
    order: [
      ["priority", "ASC"], // CRITICAL first
      ["createdAt", "ASC"],
    ],
    limit,
    offset,
  });
}

// ── Status Update ─────────────────────────────────────────────────────────────

/**
 * Update complaint status with state-machine validation.
 *
 * @param {string} complaintId
 * @param {string} newStatus
 * @param {string} agentId - User performing the transition
 * @param {object} extras - { resolution?, resolutionType?, internalNote? }
 */
export async function updateComplaintStatus(complaintId, newStatus, agentId, extras = {}) {
  const complaint = await Complaint.findByPk(complaintId);
  if (!complaint) throw Object.assign(new Error("Complaint not found."), { status: 404 });

  const { valid, reason } = validateStatusTransition(complaint.status, newStatus);
  if (!valid) throw Object.assign(new Error(reason), { status: 422 });

  const previousStatus = complaint.status;
  const updates = { status: newStatus, ...extras };

  if (newStatus === "RESOLVED") {
    updates.resolvedAt = new Date();
  }
  if (newStatus === "CLOSED") {
    updates.closedAt = new Date();
  }

  await complaint.update(updates);

  // Log to moderation
  await ModerationLog.create({
    moderatorId: agentId,
    targetType: "COMPLAINT",
    targetId: complaintId,
    action: newStatus === "RESOLVED" ? "APPROVED" : "NOTE_ADDED",
    reason: extras.resolution || extras.internalNote || null,
    metadata: { previousStatus, newStatus },
  });

  notifyComplaintStatusChanged(complaint, previousStatus);
  return complaint;
}

// ── Assign ────────────────────────────────────────────────────────────────────

export async function assignComplaint(complaintId, agentId, assignedBy) {
  const complaint = await Complaint.findByPk(complaintId);
  if (!complaint) throw Object.assign(new Error("Complaint not found."), { status: 404 });

  await complaint.update({ assignedTo: agentId, status: "UNDER_REVIEW" });

  await ModerationLog.create({
    moderatorId: assignedBy,
    targetType: "COMPLAINT",
    targetId: complaintId,
    action: "NOTE_ADDED",
    reason: `Complaint assigned to agent ${agentId}`,
    metadata: { assignedTo: agentId },
  });

  return complaint;
}

// ── Escalate ─────────────────────────────────────────────────────────────────

export async function escalateComplaint(complaintId, reason, agentId) {
  const complaint = await Complaint.findByPk(complaintId);
  if (!complaint) throw Object.assign(new Error("Complaint not found."), { status: 404 });

  await complaint.update({
    status: "ESCALATED",
    priority: "HIGH",
    slaDeadline: computeSlaDeadline("HIGH"),
  });

  await ModerationLog.create({
    moderatorId: agentId,
    targetType: "COMPLAINT",
    targetId: complaintId,
    action: "ESCALATED",
    reason,
    metadata: { newPriority: "HIGH" },
  });

  notifyComplaintEscalated(complaint);
  return complaint;
}

// ── Messages ──────────────────────────────────────────────────────────────────

/**
 * Add a message to a complaint thread.
 *
 * @param {string} complaintId
 * @param {string} senderId
 * @param {string} senderRole  - CUSTOMER | AGENT | ADMIN | BOT
 * @param {string} message
 * @param {object} options - { isInternal?, attachments? }
 */
export async function addComplaintMessage(complaintId, senderId, senderRole, message, options = {}) {
  const complaint = await Complaint.findByPk(complaintId);
  if (!complaint) throw Object.assign(new Error("Complaint not found."), { status: 404 });

  if (["CLOSED", "REJECTED"].includes(complaint.status)) {
    throw Object.assign(new Error("Cannot add messages to a closed or rejected complaint."), { status: 422 });
  }

  const msg = await ComplaintMessage.create({
    complaintId,
    senderId,
    senderRole,
    message,
    attachments: options.attachments || [],
    isInternal: options.isInternal || false,
  });

  // If customer replies, move status back to UNDER_REVIEW if it was AWAITING_CUSTOMER
  if (senderRole === "CUSTOMER" && complaint.status === "AWAITING_CUSTOMER") {
    await complaint.update({ status: "UNDER_REVIEW" });
  }

  notifyComplaintMessage(msg, complaint);
  return msg;
}

// ── Satisfaction Rating ───────────────────────────────────────────────────────

export async function rateComplaintResolution(complaintId, userId, rating, comment = null) {
  const complaint = await Complaint.findOne({ where: { id: complaintId, userId } });
  if (!complaint) throw Object.assign(new Error("Complaint not found."), { status: 404 });

  if (!["RESOLVED", "CLOSED"].includes(complaint.status)) {
    throw Object.assign(new Error("You can only rate resolved complaints."), { status: 422 });
  }

  await complaint.update({ satisfactionRating: rating, satisfactionComment: comment });
  return complaint;
}

// ── SLA Breach Check (cron-callable) ─────────────────────────────────────────

/**
 * Mark all overdue open complaints as SLA breached.
 * Should be called by a cron job every 15–30 minutes.
 */
export async function checkAndMarkSlaBreaches() {
  const [affected] = await Complaint.update(
    { slaBreached: true },
    {
      where: {
        slaBreached: false,
        slaDeadline: { [Op.lt]: new Date() },
        status: { [Op.notIn]: ["RESOLVED", "CLOSED", "REJECTED"] },
      },
    }
  );

  if (affected > 0) {
    console.log(`[SLA] Marked ${affected} complaint(s) as SLA breached.`);
  }

  return affected;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getSlaDescription(priority) {
  const map = {
    CRITICAL: "4 hours",
    HIGH: "12 hours",
    MEDIUM: "48 hours",
    LOW: "72 hours",
  };
  return map[priority] || "48 hours";
}
