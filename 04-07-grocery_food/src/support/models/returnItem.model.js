import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

/**
 * ReturnItem
 * ──────────
 * Line-item breakdown of a ReturnRequest. Supports partial returns — a
 * customer can return 1 of 3 ordered items.
 *
 * Item-level approval/rejection allows admins to approve some items and
 * reject others within the same return request (e.g., approve the
 * damaged item but reject the change-of-mind item if it's non-returnable).
 */
const ReturnItem = sequelize.define(
  "ReturnItem",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    returnRequestId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "return_requests", key: "id" },
      onDelete: "CASCADE",
    },
    orderItemId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "order_items", key: "id" },
      onDelete: "RESTRICT",
    },

    // ── Quantity ──────────────────────────────────────────────────────────────
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 1 },
      comment: "Quantity of this item to return (≤ ordered quantity)",
    },

    // ── Price snapshot ────────────────────────────────────────────────────────
    unitPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "Price per unit at time of order (from order_items snapshot)",
    },

    // ── Inspection ────────────────────────────────────────────────────────────
    condition: {
      type: DataTypes.ENUM("UNOPENED", "OPENED", "DAMAGED", "NOT_RECEIVED"),
      allowNull: true,
      comment: "Item condition as reported by customer or assessed on inspection",
    },

    // ── Item-level decision ───────────────────────────────────────────────────
    isApproved: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      comment: "null = pending, true = approved, false = rejected",
    },
    rejectionReason: {
      type: DataTypes.STRING,
      allowNull: true,
      comment:
        "Why this specific item was rejected (e.g. non-returnable category, policy window expired)",
    },
    approvedRefundAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: "Refund amount approved for this item (may be partial)",
    },

    // ── Product policy snapshot ───────────────────────────────────────────────
    productPolicySnapshot: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment:
        "Snapshot of returnPolicy, isReturnable, isRefundable, returnWindowDays at order time",
    },
  },
  {
    tableName: "return_items",
    timestamps: true,
  }
);

export default ReturnItem;
