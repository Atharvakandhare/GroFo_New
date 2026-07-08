/**
 * return.service.js
 * ─────────────────
 * Business logic for return requests, per-item approvals/rejections,
 * pickup scheduling, and triggering refunds upon completion.
 */

import { ReturnRequest, ReturnItem, RefundTransaction, ModerationLog } from "../models/index.js";
import { Order, OrderItem } from "../../common/models/index.js";
import Product from "../../grocery/models/product.model.js";
import {
  canReturn,
  canRefund,
  computeRefundAmount,
  buildPolicySnapshot,
} from "./policy.service.js";
import { createRefundRecord, initiateRefund } from "./refund.service.js";
import { notifyReturnStatusChanged } from "./notification.service.js";

// ── Create Return Request ─────────────────────────────────────────────────────

/**
 * Create a return request with one or more items.
 *
 * @param {object} data
 * @param {string} data.userId
 * @param {string} data.orderId
 * @param {string} data.reason - ENUM value
 * @param {string} data.reasonDetails
 * @param {string[]} data.evidence - image URLs
 * @param {string} data.refundMethod
 * @param {Array<{orderItemId, quantity}>} data.items - Items to return
 * @returns {ReturnRequest}
 */
export async function createReturnRequest(data) {
  const { userId, orderId, reason, reasonDetails, evidence = [], refundMethod, items } = data;

  // Fetch the order with its items
  const order = await Order.findOne({
    where: { id: orderId, customerId: userId },
    include: [{ model: OrderItem, as: "items" }],
  });

  if (!order) throw Object.assign(new Error("Order not found or does not belong to you."), { status: 404 });

  // Check each item's eligibility
  const eligibilityResults = [];
  for (const { orderItemId, quantity } of items) {
    const orderItem = order.items.find((i) => i.id === orderItemId);
    if (!orderItem) throw Object.assign(new Error(`Order item ${orderItemId} not found in this order.`), { status: 400 });

    if (quantity > orderItem.quantity) {
      throw Object.assign(
        new Error(`Cannot return ${quantity} units of "${orderItem.productName}" — only ${orderItem.quantity} were ordered.`),
        { status: 422 }
      );
    }

    // Load product for policy check (null for dishes)
    let product = null;
    if (orderItem.productId) {
      product = await Product.findByPk(orderItem.productId);
    }

    const { eligible, reason: blockReason, policy } = canReturn(order, orderItem, product);
    if (!eligible) {
      throw Object.assign(new Error(blockReason), { status: 422 });
    }

    eligibilityResults.push({ orderItem, product, quantity, policy });
  }

  // Compute requested refund amount
  const itemsForCalc = eligibilityResults.map(({ orderItem, quantity, policy }) => ({
    orderItem,
    returnItem: { quantity, unitPrice: orderItem.price },
  }));
  const requestedAmount = computeRefundAmount(itemsForCalc, order);

  // Create the return request
  const returnRequest = await ReturnRequest.create({
    userId,
    orderId,
    reason,
    reasonDetails,
    evidence,
    refundMethod: refundMethod || "ORIGINAL_PAYMENT",
    requestedRefundAmount: requestedAmount,
    status: "REQUESTED",
    policySnapshot: {
      returnWindowDays: 7,
      checkedAt: new Date().toISOString(),
    },
  });

  // Create per-item return entries
  for (const { orderItem, quantity, policy } of eligibilityResults) {
    await ReturnItem.create({
      returnRequestId: returnRequest.id,
      orderItemId: orderItem.id,
      quantity,
      unitPrice: orderItem.price,
      condition: null, // Set on inspection
      isApproved: null, // Pending
      productPolicySnapshot: policy,
    });
  }

  notifyReturnStatusChanged(returnRequest, "REQUESTED");
  return returnRequest;
}

// ── Fetch ─────────────────────────────────────────────────────────────────────

export async function getReturnById(returnId, userId = null) {
  const where = { id: returnId };
  if (userId) where.userId = userId;

  return ReturnRequest.findOne({
    where,
    include: [
      {
        model: ReturnItem,
        as: "items",
        include: [{ model: OrderItem, as: "orderItem" }],
      },
    ],
  });
}

export async function getMyReturns(userId, { page = 1, limit = 10 } = {}) {
  const offset = (page - 1) * limit;
  return ReturnRequest.findAndCountAll({
    where: { userId },
    include: [{ model: ReturnItem, as: "items" }],
    order: [["createdAt", "DESC"]],
    limit,
    offset,
  });
}

export async function getAllReturns({ page = 1, limit = 20, status } = {}) {
  const where = {};
  if (status) where.status = status;

  const offset = (page - 1) * limit;
  return ReturnRequest.findAndCountAll({
    where,
    include: [{ model: ReturnItem, as: "items" }],
    order: [["createdAt", "DESC"]],
    limit,
    offset,
  });
}

// ── Approve ───────────────────────────────────────────────────────────────────

/**
 * Admin approves a return request (all or per-item).
 *
 * @param {string} returnId
 * @param {string} adminId
 * @param {Array<{returnItemId, approved, rejectionReason?}>} itemDecisions
 * @param {string|null} adminNote
 */
export async function approveReturnRequest(returnId, adminId, itemDecisions, adminNote = null) {
  const returnRequest = await ReturnRequest.findByPk(returnId, {
    include: [{ model: ReturnItem, as: "items" }],
  });
  if (!returnRequest) throw Object.assign(new Error("Return request not found."), { status: 404 });

  if (!["REQUESTED"].includes(returnRequest.status)) {
    throw Object.assign(new Error(`Cannot approve a return in status: ${returnRequest.status}`), { status: 422 });
  }

  let totalApprovedAmount = 0;
  let anyApproved = false;

  // Apply per-item decisions
  for (const { returnItemId, approved, rejectionReason, approvedAmount } of itemDecisions) {
    const item = returnRequest.items.find((i) => i.id === returnItemId);
    if (!item) continue;

    const approvedRefund = approved
      ? (approvedAmount || item.quantity * parseFloat(item.unitPrice))
      : 0;

    await item.update({
      isApproved: approved,
      rejectionReason: approved ? null : rejectionReason,
      approvedRefundAmount: approvedRefund,
    });

    if (approved) {
      totalApprovedAmount += approvedRefund;
      anyApproved = true;
    }
  }

  const newStatus = anyApproved ? "APPROVED" : "REJECTED";
  await returnRequest.update({
    status: newStatus,
    approvedRefundAmount: totalApprovedAmount,
    adminNote,
  });

  await ModerationLog.create({
    moderatorId: adminId,
    targetType: "RETURN_REQUEST",
    targetId: returnId,
    action: anyApproved ? "RETURN_APPROVED" : "RETURN_REJECTED",
    reason: adminNote,
    metadata: { approvedAmount: totalApprovedAmount },
  });

  notifyReturnStatusChanged(returnRequest, newStatus);
  return returnRequest;
}

// ── Reject ────────────────────────────────────────────────────────────────────

export async function rejectReturnRequest(returnId, adminId, rejectionReason) {
  const returnRequest = await ReturnRequest.findByPk(returnId);
  if (!returnRequest) throw Object.assign(new Error("Return request not found."), { status: 404 });

  await returnRequest.update({ status: "REJECTED", rejectionReason });

  await ModerationLog.create({
    moderatorId: adminId,
    targetType: "RETURN_REQUEST",
    targetId: returnId,
    action: "RETURN_REJECTED",
    reason: rejectionReason,
  });

  notifyReturnStatusChanged(returnRequest, "REJECTED");
  return returnRequest;
}

// ── Inspect & Complete ────────────────────────────────────────────────────────

/**
 * Mark return as inspected. Optionally adjust approved refund amount.
 *
 * @param {string} returnId
 * @param {string} adminId
 * @param {string} inspectionNote
 * @param {number|null} finalRefundAmount - Override if inspection changes the amount
 */
export async function markReturnInspected(returnId, adminId, inspectionNote, finalRefundAmount = null) {
  const returnRequest = await ReturnRequest.findByPk(returnId);
  if (!returnRequest) throw Object.assign(new Error("Return request not found."), { status: 404 });

  const updates = {
    status: "INSPECTED",
    inspectionNote,
  };

  if (finalRefundAmount !== null) {
    updates.approvedRefundAmount = finalRefundAmount;
  }

  await returnRequest.update(updates);
  await ModerationLog.create({
    moderatorId: adminId,
    targetType: "RETURN_REQUEST",
    targetId: returnId,
    action: "NOTE_ADDED",
    reason: inspectionNote,
    metadata: { finalRefundAmount },
  });

  return returnRequest;
}

/**
 * Complete return and trigger refund.
 *
 * @param {string} returnId
 * @param {string} adminId
 * @param {string|null} gatewayPaymentId - Razorpay payment_id from original order
 */
export async function completeReturnAndRefund(returnId, adminId, gatewayPaymentId = null) {
  const returnRequest = await ReturnRequest.findOne({
    where: { id: returnId },
    include: [{ model: Order, as: "order" }],
  });
  if (!returnRequest) throw Object.assign(new Error("Return request not found."), { status: 404 });

  if (!["APPROVED", "INSPECTED", "PICKED_UP"].includes(returnRequest.status)) {
    throw Object.assign(new Error(`Cannot complete return in status: ${returnRequest.status}`), { status: 422 });
  }

  await returnRequest.update({ status: "COMPLETED", resolvedAt: new Date() });

  // Create and initiate refund
  const refundTxn = await createRefundRecord({
    referenceType: "RETURN",
    referenceId: returnId,
    orderId: returnRequest.orderId,
    userId: returnRequest.userId,
    amount: returnRequest.approvedRefundAmount,
    method: returnRequest.refundMethod || "WALLET",
    initiatedBy: adminId,
    gatewayPaymentId,
  });

  await initiateRefund(refundTxn.id);

  notifyReturnStatusChanged(returnRequest, "COMPLETED");
  return { returnRequest, refundTransaction: refundTxn };
}
