import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

/**
 * DeliverySlot
 * ─────────────
 * Time windows during which the store accepts deliveries.
 * Slots can be day-specific (dayOfWeek 0-6) or apply every day (dayOfWeek = null).
 * Example: "Morning 9–11 AM", "Evening 5–7 PM"
 */
const DeliverySlot = sequelize.define(
  "DeliverySlot",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    storeId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "stores", key: "id" },
      onDelete: "CASCADE",
    },

    // ── Schedule ─────────────────────────────────────────────────────────────────
    dayOfWeek: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: { min: 0, max: 6 },
      comment: "0=Sunday…6=Saturday. NULL = applies every day",
    },
    label: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Human-readable label, e.g. "Morning 9-11 AM"',
    },
    startTime: {
      type: DataTypes.STRING(5),
      allowNull: false,
      comment: "HH:MM (24-hour)",
    },
    endTime: {
      type: DataTypes.STRING(5),
      allowNull: false,
      comment: "HH:MM (24-hour)",
    },

    // ── Capacity ─────────────────────────────────────────────────────────────────
    maxOrders: {
      type: DataTypes.INTEGER,
      defaultValue: 20,
      comment: "Maximum number of orders accepted in this slot per day",
    },

    // ── Status ───────────────────────────────────────────────────────────────────
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    tableName: "delivery_slots",
    timestamps: true,
  },
);

export default DeliverySlot;
