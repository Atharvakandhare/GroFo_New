/**
 * refund.service.js
 * ─────────────────
 * Handles refund initiation, Razorpay API calls, wallet credits,
 * and webhook/callback processing.
 *
 * Refund methods:
 *  - RAZORPAY      → calls Razorpay refunds.create() using original payment_id
 *  - WALLET        → credits user's loyaltyPoints (adjust to your wallet model)
 *  - BANK_TRANSFER → manual offline (admin confirms manually)
 *  - CASH          → COD orders, admin marks as completed
 */

import Razorpay from "razorpay";
import { RefundTransaction, ModerationLog } from "../models/index.js";
import { User, Order } from "../../common/models/index.js";
import { notifyRefundProcessed, notifyRefundFailed } from "./notification.service.js";

// ── Razorpay Client ───────────────────────────────────────────────────────────

let razorpayClient = null;

function getRazorpay() {
  if (!razorpayClient) {
    razorpayClient = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return razorpayClient;
}

// ── Create Refund Record ──────────────────────────────────────────────────────

/**
 * Create a pending RefundTransaction record.
 * Call this BEFORE initiating the actual payment refund.
 *
 * @param {object} data
 * @returns {RefundTransaction}
 */
export async function createRefundRecord(data) {
  const {
    referenceType,
    referenceId,
    orderId,
    userId,
    amount,
    method,
    initiatedBy = null,
    notes = null,
    gatewayPaymentId = null,
  } = data;

  return RefundTransaction.create({
    referenceType,
    referenceId,
    orderId,
    userId,
    amount,
    method,
    status: "PENDING",
    initiatedBy,
    notes,
    gatewayPaymentId,
  });
}

// ── Initiate Refund ───────────────────────────────────────────────────────────

/**
 * Initiate a refund for an existing RefundTransaction record.
 * Routes to the correct method based on `method` field.
 *
 * @param {string} refundTransactionId
 * @returns {RefundTransaction} updated record
 */
export async function initiateRefund(refundTransactionId) {
  const txn = await RefundTransaction.findByPk(refundTransactionId);
  if (!txn) throw Object.assign(new Error("Refund transaction not found."), { status: 404 });

  if (!["PENDING", "FAILED"].includes(txn.status)) {
    throw Object.assign(
      new Error(`Refund is already in status: ${txn.status}. Cannot re-initiate.`),
      { status: 422 }
    );
  }

  try {
    await txn.update({ status: "INITIATED", initiatedAt: new Date() });

    let result;
    switch (txn.method) {
      case "RAZORPAY":
        result = await processRazorpayRefund(txn);
        break;
      case "WALLET":
        result = await processWalletRefund(txn);
        break;
      case "BANK_TRANSFER":
        result = await processBankTransferRefund(txn);
        break;
      case "CASH":
        result = await processCashRefund(txn);
        break;
      default:
        throw new Error(`Unknown refund method: ${txn.method}`);
    }

    await txn.update({
      status: "PROCESSED",
      processedAt: new Date(),
      gatewayRefundId: result.gatewayRefundId || null,
      gatewayResponse: result.rawResponse || null,
    });

    notifyRefundProcessed(txn);
    return txn;
  } catch (err) {
    console.error("[RefundService] Refund failed:", err.message);

    await txn.update({
      status: "FAILED",
      failureReason: err.message,
      retryCount: (txn.retryCount || 0) + 1,
    });

    notifyRefundFailed(txn);
    throw err;
  }
}

// ── Razorpay Refund ───────────────────────────────────────────────────────────

async function processRazorpayRefund(txn) {
  if (!txn.gatewayPaymentId) {
    throw new Error("Razorpay payment_id is required for online refund but is missing.");
  }

  const razorpay = getRazorpay();
  const amountInPaise = Math.round(parseFloat(txn.amount) * 100);

  const response = await razorpay.payments.refund(txn.gatewayPaymentId, {
    amount: amountInPaise,
    speed: "optimum", // "normal" (5-7 days) | "optimum" (instant if possible)
    notes: {
      refund_number: txn.refundNumber,
      reference_type: txn.referenceType,
      reference_id: txn.referenceId,
    },
  });

  return {
    gatewayRefundId: response.id,
    rawResponse: response,
  };
}

// ── Wallet Refund ─────────────────────────────────────────────────────────────

async function processWalletRefund(txn) {
  const user = await User.findByPk(txn.userId);
  if (!user) throw new Error(`User ${txn.userId} not found for wallet refund.`);

  // Credit loyaltyPoints as wallet balance (1 point = ₹1)
  // Adjust this to your wallet model if you have a separate wallet table
  const pointsToCredit = Math.round(parseFloat(txn.amount));
  await user.update({
    loyaltyPoints: user.loyaltyPoints + pointsToCredit,
  });

  return {
    gatewayRefundId: null,
    rawResponse: { creditedPoints: pointsToCredit, newBalance: user.loyaltyPoints + pointsToCredit },
  };
}

// ── Bank Transfer ─────────────────────────────────────────────────────────────

async function processBankTransferRefund(txn) {
  // Manual process — mark as initiated, admin confirms completion separately
  // In a full implementation, you'd integrate with a payment rail here
  return {
    gatewayRefundId: null,
    rawResponse: { note: "Bank transfer initiated manually by admin. Awaiting confirmation." },
  };
}

// ── Cash Refund ───────────────────────────────────────────────────────────────

async function processCashRefund(txn) {
  // COD order — driver/store hands cash back to customer
  return {
    gatewayRefundId: null,
    rawResponse: { note: "Cash refund to be handled by delivery agent/store." },
  };
}

// ── Webhook Handler ───────────────────────────────────────────────────────────

/**
 * Process Razorpay refund webhook payload.
 * Verify signature before calling this.
 *
 * @param {object} payload - Razorpay webhook event payload
 */
export async function handleRazorpayRefundWebhook(payload) {
  const event = payload.event;
  const refundData = payload.payload?.refund?.entity;

  if (!refundData) return;

  const txn = await RefundTransaction.findOne({
    where: { gatewayRefundId: refundData.id },
  });

  if (!txn) {
    console.warn("[RefundService] Webhook received for unknown refund:", refundData.id);
    return;
  }

  if (event === "refund.processed") {
    await txn.update({
      status: "PROCESSED",
      processedAt: new Date(),
      gatewayResponse: { ...txn.gatewayResponse, webhookEvent: payload },
    });
    notifyRefundProcessed(txn);
  } else if (event === "refund.failed") {
    await txn.update({
      status: "FAILED",
      failureReason: refundData.description || "Payment gateway reported refund failure.",
      gatewayResponse: { ...txn.gatewayResponse, webhookEvent: payload },
    });
    notifyRefundFailed(txn);
  }
}

// ── Admin: Get All Refunds ────────────────────────────────────────────────────

export async function getAllRefunds({ page = 1, limit = 20, status, method, userId } = {}) {
  const where = {};
  if (status) where.status = status;
  if (method) where.method = method;
  if (userId) where.userId = userId;

  const offset = (page - 1) * limit;
  return RefundTransaction.findAndCountAll({
    where,
    include: [
      { model: User, as: "user", attributes: ["id", "name", "email", "phone"] },
      { model: Order, as: "order", attributes: ["id", "orderNumber", "grandTotal", "paymentMethod"] },
    ],
    order: [["createdAt", "DESC"]],
    limit,
    offset,
  });
}
