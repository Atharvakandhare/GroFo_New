import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

/**
 * ModerationLog
 * ─────────────
 * Immutable audit log for all moderation actions taken by admins/agents.
 * Polymorphic — can target: REVIEW, COMPLAINT, USER, PRODUCT, RESTAURANT.
 *
 * Records are append-only; never updated or deleted.
 */
const ModerationLog = sequelize.define(
  "ModerationLog",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    // ── Actor ─────────────────────────────────────────────────────────────────
    moderatorId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "users", key: "id" },
      onDelete: "RESTRICT",
      comment: "Admin or agent who performed the action",
    },

    // ── Target (Polymorphic) ──────────────────────────────────────────────────
    targetType: {
      type: DataTypes.ENUM(
        "REVIEW",
        "COMPLAINT",
        "USER",
        "PRODUCT",
        "RESTAURANT",
        "RETURN_REQUEST",
        "EXCHANGE_REQUEST"
      ),
      allowNull: false,
    },
    targetId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: "ID of the entity being moderated",
    },

    // ── Action ────────────────────────────────────────────────────────────────
    action: {
      type: DataTypes.ENUM(
        "APPROVED",
        "REJECTED",
        "FLAGGED",
        "WARNED",
        "SUSPENDED",
        "BANNED",
        "REINSTATED",
        "ESCALATED",
        "NOTE_ADDED",
        "REFUND_ISSUED",
        "REFUND_REJECTED",
        "RETURN_APPROVED",
        "RETURN_REJECTED",
        "EXCHANGE_APPROVED",
        "EXCHANGE_REJECTED"
      ),
      allowNull: false,
    },

    // ── Details ───────────────────────────────────────────────────────────────
    reason: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Why this action was taken",
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "Any additional structured data (e.g. suspension duration, refund amount)",
    },
  },
  {
    tableName: "moderation_logs",
    timestamps: true,
    updatedAt: false, // Logs are append-only
  }
);

export default ModerationLog;
