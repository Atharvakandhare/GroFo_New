import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

/**
 * ReturnRequest
 * ─────────────
 * Tracks a customer's return initiation for one or more items in an order.
 * Supports partial returns (individual items via ReturnItem).
 *
 * Policy enforcement (return window, eligibility) is done in policy.service.js
 * BEFORE a ReturnRequest is created — so any record here has already passed validation.
 *
 * Non-returnable / non-refundable products are blocked at the service layer
 * by checking Product.returnPolicy and Product.isReturnable flags.
 */
const ReturnRequest = sequelize.define(
  "ReturnRequest",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    // ── Identification ───────────────────────────────────────────────────────
    returnNumber: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false,
      comment: "Human-readable return ID, e.g. RET-A1B2C3",
    },

    // ── Actors ───────────────────────────────────────────────────────────────
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "users", key: "id" },
      onDelete: "CASCADE",
    },
    orderId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "orders", key: "id" },
      onDelete: "RESTRICT",
    },

    // ── Classification ────────────────────────────────────────────────────────
    reason: {
      type: DataTypes.ENUM(
        "WRONG_ITEM",
        "DAMAGED",
        "EXPIRED",
        "CHANGE_OF_MIND",
        "QUANTITY_MISMATCH",
        "QUALITY_ISSUE",
        "NOT_AS_DESCRIBED",
        "MISSING_PARTS"
      ),
      allowNull: false,
    },
    reasonDetails: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Additional description from the customer",
    },
    evidence: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
      comment: "URLs of uploaded photos/videos of the issue",
    },

    // ── Status ────────────────────────────────────────────────────────────────
    status: {
      type: DataTypes.ENUM(
        "REQUESTED",
        "APPROVED",
        "REJECTED",
        "PICKUP_SCHEDULED",
        "PICKED_UP",
        "INSPECTED",
        "COMPLETED",
        "CANCELLED"
      ),
      defaultValue: "REQUESTED",
    },

    // ── Financials ────────────────────────────────────────────────────────────
    refundMethod: {
      type: DataTypes.ENUM(
        "ORIGINAL_PAYMENT",
        "WALLET_CREDIT",
        "BANK_TRANSFER"
      ),
      allowNull: true,
      comment: "How the refund will be issued once return is approved",
    },
    requestedRefundAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: "Amount customer expects to be refunded",
    },
    approvedRefundAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: "Actual approved refund amount (may differ after inspection)",
    },

    // ── Admin ─────────────────────────────────────────────────────────────────
    adminNote: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Internal admin note about this return",
    },
    rejectionReason: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Reason shown to customer if return is rejected",
    },

    // ── Logistics ─────────────────────────────────────────────────────────────
    pickupScheduledAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    pickedUpAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    // ── Inspection ────────────────────────────────────────────────────────────
    inspectionNote: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Quality inspection findings by warehouse/store staff",
    },

    // ── Completion ────────────────────────────────────────────────────────────
    resolvedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    // ── Policy Snapshot ───────────────────────────────────────────────────────
    policySnapshot: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Snapshot of the return policy active at the time of request (audit trail)",
    },
  },
  {
    tableName: "return_requests",
    timestamps: true,
    hooks: {
      beforeValidate: (req) => {
        if (!req.returnNumber) {
          req.returnNumber = "RET-" + Date.now().toString(36).toUpperCase();
        }
      },
    },
  }
);

export default ReturnRequest;
