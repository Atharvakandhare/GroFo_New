/**
 * exchange.service.js
 * ───────────────────
 * Business logic for product exchange requests.
 * Exchange = Return (Phase 1) + Replacement order (Phase 2).
 *
 * Non-returnable / non-exchangeable products are blocked by policy.service.js.
 */

import { ExchangeRequest, ReturnRequest, ModerationLog } from "../models/index.js";
import { Order, OrderItem } from "../../common/models/index.js";
import Product from "../../grocery/models/product.model.js";
import { canExchange } from "./policy.service.js";
import { notifyExchangeStatusChanged } from "./notification.service.js";

// ── Create Exchange Request ───────────────────────────────────────────────────

/**
 * @param {object} data
 * @param {string} data.userId
 * @param {string} data.orderId
 * @param {string} data.orderItemId
 * @param {string} data.reason
 * @param {string} data.reasonDetails
 * @param {string[]} data.evidence
 * @param {string|null} data.replacementProductId - null = same product
 * @param {string|null} data.replacementVariantId
 * @param {number} data.replacementQuantity
 * @returns {ExchangeRequest}
 */
export async function createExchangeRequest(data) {
  const {
    userId,
    orderId,
    orderItemId,
    reason,
    reasonDetails,
    evidence = [],
    replacementProductId = null,
    replacementVariantId = null,
    replacementQuantity = 1,
  } = data;

  // Load order and item
  const order = await Order.findOne({
    where: { id: orderId, customerId: userId },
    include: [{ model: OrderItem, as: "items" }],
  });
  if (!order) throw Object.assign(new Error("Order not found."), { status: 404 });

  const orderItem = order.items.find((i) => i.id === orderItemId);
  if (!orderItem) throw Object.assign(new Error("Order item not found."), { status: 404 });

  // Policy check
  let product = null;
  if (orderItem.productId) {
    product = await Product.findByPk(orderItem.productId);
  }

  const { eligible, reason: blockReason } = canExchange(order, orderItem, product);
  if (!eligible) throw Object.assign(new Error(blockReason), { status: 422 });

  const exchange = await ExchangeRequest.create({
    userId,
    orderId,
    orderItemId,
    reason,
    reasonDetails,
    evidence,
    replacementProductId: replacementProductId || orderItem.productId,
    replacementVariantId: replacementVariantId || orderItem.variantId,
    replacementQuantity,
    status: "REQUESTED",
  });

  notifyExchangeStatusChanged(exchange, "REQUESTED");
  return exchange;
}

// ── Fetch ─────────────────────────────────────────────────────────────────────

export async function getExchangeById(exchangeId, userId = null) {
  const where = { id: exchangeId };
  if (userId) where.userId = userId;

  return ExchangeRequest.findOne({
    where,
    include: [
      { model: ReturnRequest, as: "linkedReturn" },
      { model: Order, as: "originalOrder" },
    ],
  });
}

// ── Approve ───────────────────────────────────────────────────────────────────

/**
 * Admin approves an exchange.
 * Creates a linked ReturnRequest automatically.
 *
 * @param {string} exchangeId
 * @param {string} adminId
 * @param {string|null} adminNote
 */
export async function approveExchange(exchangeId, adminId, adminNote = null) {
  const exchange = await ExchangeRequest.findByPk(exchangeId);
  if (!exchange) throw Object.assign(new Error("Exchange request not found."), { status: 404 });

  if (exchange.status !== "REQUESTED") {
    throw Object.assign(new Error(`Cannot approve exchange in status: ${exchange.status}`), { status: 422 });
  }

  // Auto-create a linked return for item pickup
  const linkedReturn = await ReturnRequest.create({
    userId: exchange.userId,
    orderId: exchange.orderId,
    reason: "WRONG_ITEM", // Default reason for exchange-triggered returns
    reasonDetails: `Auto-created for exchange ${exchange.exchangeNumber}`,
    refundMethod: "WALLET_CREDIT", // No refund for exchanges — wallet isn't used
    requestedRefundAmount: 0,
    status: "APPROVED",
  });

  await exchange.update({
    status: "APPROVED",
    returnRequestId: linkedReturn.id,
    adminNote,
  });

  await ModerationLog.create({
    moderatorId: adminId,
    targetType: "EXCHANGE_REQUEST",
    targetId: exchangeId,
    action: "EXCHANGE_APPROVED",
    reason: adminNote,
    metadata: { linkedReturnId: linkedReturn.id },
  });

  notifyExchangeStatusChanged(exchange, "APPROVED");
  return exchange;
}

// ── Reject ────────────────────────────────────────────────────────────────────

export async function rejectExchange(exchangeId, adminId, rejectionReason) {
  const exchange = await ExchangeRequest.findByPk(exchangeId);
  if (!exchange) throw Object.assign(new Error("Exchange request not found."), { status: 404 });

  await exchange.update({ status: "REJECTED", rejectionReason });

  await ModerationLog.create({
    moderatorId: adminId,
    targetType: "EXCHANGE_REQUEST",
    targetId: exchangeId,
    action: "EXCHANGE_REJECTED",
    reason: rejectionReason,
  });

  notifyExchangeStatusChanged(exchange, "REJECTED");
  return exchange;
}

// ── Mark Replacement Ordered ──────────────────────────────────────────────────

/**
 * Link the replacement order after it's been placed.
 *
 * @param {string} exchangeId
 * @param {string} newOrderId
 * @param {string} adminId
 */
export async function markReplacementOrdered(exchangeId, newOrderId, adminId) {
  const exchange = await ExchangeRequest.findByPk(exchangeId);
  if (!exchange) throw Object.assign(new Error("Exchange request not found."), { status: 404 });

  await exchange.update({ status: "REPLACEMENT_ORDERED", newOrderId });

  await ModerationLog.create({
    moderatorId: adminId,
    targetType: "EXCHANGE_REQUEST",
    targetId: exchangeId,
    action: "NOTE_ADDED",
    reason: `Replacement order ${newOrderId} placed.`,
    metadata: { newOrderId },
  });

  notifyExchangeStatusChanged(exchange, "REPLACEMENT_ORDERED");
  return exchange;
}

// ── Complete ──────────────────────────────────────────────────────────────────

export async function completeExchange(exchangeId, adminId) {
  const exchange = await ExchangeRequest.findByPk(exchangeId);
  if (!exchange) throw Object.assign(new Error("Exchange request not found."), { status: 404 });

  await exchange.update({ status: "COMPLETED", resolvedAt: new Date() });

  notifyExchangeStatusChanged(exchange, "COMPLETED");
  return exchange;
}
