import { DataTypes } from "sequelize";
import { sequelize } from "../models/index.js";

/**
 * StoreSchedule
 * ─────────────
 * One row per day-of-week per store (7 rows total).
 * Supports: open/close times, break times, holidays.
 */
const StoreSchedule = sequelize.define(
  "StoreSchedule",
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

    // ── Day ──────────────────────────────────────────────────────────────────────
    dayOfWeek: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 0, max: 6 },
      comment: "0 = Sunday, 1 = Monday … 6 = Saturday",
    },

    // ── Hours ────────────────────────────────────────────────────────────────────
    isOpen: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "Whether the store operates on this day of the week",
    },
    openTime: {
      type: DataTypes.STRING(5),
      allowNull: true,
      defaultValue: "09:00",
      comment: "HH:MM format (24-hour)",
    },
    closeTime: {
      type: DataTypes.STRING(5),
      allowNull: true,
      defaultValue: "21:00",
      comment: "HH:MM format (24-hour)",
    },

    // ── Break / Lunch ──────────────────────────────────────────────────────────
    breakStart: {
      type: DataTypes.STRING(5),
      allowNull: true,
      comment: "HH:MM – start of mid-day break (optional)",
    },
    breakEnd: {
      type: DataTypes.STRING(5),
      allowNull: true,
      comment: "HH:MM – end of mid-day break (optional)",
    },

    // ── Holiday Override ──────────────────────────────────────────────────────
    isHoliday: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "Mark this day of the week as a recurring holiday",
    },
    holidayNote: {
      type: DataTypes.STRING,
      allowNull: true,
      comment:
        'Optional note shown to customers (e.g. "Closed for weekly cleaning")',
    },
  },
  {
    tableName: "store_schedules",
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ["storeId", "dayOfWeek"],
        name: "store_schedule_unique_day",
      },
    ],
  },
);

export default StoreSchedule;
