import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

/**
 * PickupPoint
 * ─────────────
 * A physical location (gate, security cabin, collection counter, etc.)
 * where customers can pick up their orders instead of home delivery.
 */
const PickupPoint = sequelize.define(
  "PickupPoint",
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

    // ── Identity ─────────────────────────────────────────────────────────────────
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'e.g. "Main Gate", "Security Booth A", "Collection Counter"',
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Full address or instructions for reaching this point",
    },

    // ── Geo ──────────────────────────────────────────────────────────────────────
    latitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },
    longitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },

    // ── Timings ───────────────────────────────────────────────────────────────────
    openTime: {
      type: DataTypes.STRING(5),
      allowNull: true,
      comment: "HH:MM – when this pickup point opens",
    },
    closeTime: {
      type: DataTypes.STRING(5),
      allowNull: true,
      comment: "HH:MM – when this pickup point closes",
    },

    // ── Status ───────────────────────────────────────────────────────────────────
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    tableName: "pickup_points",
    timestamps: true,
  },
);

export default PickupPoint;
