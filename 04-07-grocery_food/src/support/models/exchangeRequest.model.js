import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

/**
 * ExchangeRequest
 * ───────────────
 * Tracks a product exchange. An exchange is a two-phase process:
 *   Phase 1 — Return: existing ReturnRequest is created and approved.
 *   Phase 2 — Replacement: a new order is placed for the replacement item.
 *
 * For food/restaurant items, exchange is not applicable (food is consumed).
 * Exchange eligibility is enforced by policy.service.js.
 */
const ExchangeRequest = sequelize.define(
  "ExchangeRequest",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    // ── Identification ───────────────────────────────────────────────────────
    exchangeNumber: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false,
      comment: "Human-readable exchange ID, e.g. EXC-A1B2C3",
    },

    // ── Actors ───────────────────────────────────────────────────────────────
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "users", key: "id" },
      onDelete: "CASCADE",
    },

    // ── Source ────────────────────────────────────────────────────────────────
    orderId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "orders", key: "id" },
      onDelete: "RESTRICT",
      comment: "Original order that contains the item to be exchanged",
    },
    orderItemId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "order_items", key: "id" },
      onDelete: "RESTRICT",
      comment: "The specific order item being exchanged",
    },
    returnRequestId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "return_requests", key: "id" },
      onDelete: "SET NULL",
      comment: "Linked return request for the item pickup/return",
    },

    // ── Replacement ───────────────────────────────────────────────────────────
    replacementProductId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "products", key: "id" },
      onDelete: "SET NULL",
      comment: "Replacement product requested (may differ from original if size/variant change)",
    },
    replacementVariantId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "product_variants", key: "id" },
      onDelete: "SET NULL",
    },
    replacementQuantity: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      validate: { min: 1 },
    },
    newOrderId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "orders", key: "id" },
      onDelete: "SET NULL",
      comment: "Replacement order placed once exchange is approved",
    },

    // ── Reason ────────────────────────────────────────────────────────────────
    reason: {
      type: DataTypes.ENUM(
        "WRONG_SIZE",
        "WRONG_VARIANT",
        "DAMAGED",
        "DEFECTIVE",
        "NOT_AS_DESCRIBED"
      ),
      allowNull: false,
    },
    reasonDetails: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    evidence: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
    },

    // ── Status ────────────────────────────────────────────────────────────────
    status: {
      type: DataTypes.ENUM(
        "REQUESTED",
        "APPROVED",
        "REJECTED",
        "RETURN_INITIATED",
        "REPLACEMENT_ORDERED",
        "COMPLETED",
        "CANCELLED"
      ),
      defaultValue: "REQUESTED",
    },

    // ── Admin ─────────────────────────────────────────────────────────────────
    adminNote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    rejectionReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    resolvedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "exchange_requests",
    timestamps: true,
    hooks: {
      beforeValidate: (req) => {
        if (!req.exchangeNumber) {
          req.exchangeNumber = "EXC-" + Date.now().toString(36).toUpperCase();
        }
      },
    },
  }
);

export default ExchangeRequest;
