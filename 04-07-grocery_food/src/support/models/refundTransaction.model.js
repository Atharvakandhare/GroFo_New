import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

/**
 * RefundTransaction
 * ─────────────────
 * Financial audit trail for every refund issued by the platform.
 * Polymorphic — can be linked to a Complaint, ReturnRequest, or Order cancellation.
 *
 * Payment methods:
 *  - RAZORPAY: calls Razorpay refunds.create(), stores gatewayRefundId
 *  - WALLET:   credits user loyaltyPoints / wallet balance
 *  - BANK_TRANSFER: manual offline transfer (admin confirms)
 *  - CASH:     for COD orders where physical cash refund is needed
 */
const RefundTransaction = sequelize.define(
  "RefundTransaction",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    // ── Identification ───────────────────────────────────────────────────────
    refundNumber: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false,
      comment: "Human-readable refund ID, e.g. REF-A1B2C3",
    },

    // ── Polymorphic Source Reference ──────────────────────────────────────────
    referenceType: {
      type: DataTypes.ENUM("COMPLAINT", "RETURN", "ORDER_CANCEL", "MANUAL"),
      allowNull: false,
      comment: "Which entity triggered this refund",
    },
    referenceId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: "ID of the complaint / return request / order that triggered the refund",
    },

    // ── Actors ───────────────────────────────────────────────────────────────
    orderId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "orders", key: "id" },
      onDelete: "SET NULL",
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "users", key: "id" },
      onDelete: "RESTRICT",
    },
    initiatedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "users", key: "id" },
      onDelete: "SET NULL",
      comment: "Admin/agent who triggered this refund (null = system-auto)",
    },

    // ── Financials ────────────────────────────────────────────────────────────
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    currency: {
      type: DataTypes.STRING,
      defaultValue: "INR",
    },

    // ── Payment Method ────────────────────────────────────────────────────────
    method: {
      type: DataTypes.ENUM("RAZORPAY", "WALLET", "BANK_TRANSFER", "CASH"),
      allowNull: false,
    },

    // ── Status ────────────────────────────────────────────────────────────────
    status: {
      type: DataTypes.ENUM(
        "PENDING",
        "INITIATED",
        "PROCESSED",
        "FAILED",
        "REVERSED"
      ),
      defaultValue: "PENDING",
    },

    // ── Gateway Data (Razorpay) ────────────────────────────────────────────────
    gatewayPaymentId: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "Original Razorpay payment_id from the order",
    },
    gatewayRefundId: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "Razorpay refund ID returned after refunds.create()",
    },
    gatewayResponse: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Raw gateway response for audit",
    },

    // ── Timestamps ────────────────────────────────────────────────────────────
    initiatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    processedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    // ── Failure ───────────────────────────────────────────────────────────────
    failureReason: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    retryCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: "Number of times this refund has been retried",
    },

    // ── Notes ─────────────────────────────────────────────────────────────────
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Internal notes about this refund",
    },
  },
  {
    tableName: "refund_transactions",
    timestamps: true,
    hooks: {
      beforeValidate: (txn) => {
        if (!txn.refundNumber) {
          txn.refundNumber = "REF-" + Date.now().toString(36).toUpperCase();
        }
      },
    },
  }
);

export default RefundTransaction;
