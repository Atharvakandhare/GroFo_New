import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

/**
 * RestaurantAd Model
 * Tracks ad campaigns — now supports CPC (Cost-Per-Click) billing from wallet.
 */
const RestaurantAd = sequelize.define(
  "RestaurantAd",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    restaurantId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(
        "PENDING",
        "ACTIVE",
        "REJECTED",
        "EXPIRED",
        "CANCELLED",
        "PAUSED",
        "OUT_OF_BUDGET",
      ),
      defaultValue: "PENDING",
    },
    adType: {
      type: DataTypes.ENUM("FEATURED_LISTING"),
      defaultValue: "FEATURED_LISTING",
    },
    campaignType: {
      type: DataTypes.ENUM("CPC", "FLAT_FEE"),
      defaultValue: "CPC",
    },
    durationDays: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
    },
    startDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    endDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    // ── Budget & Billing ────────────────────────────────────────────────────────
    dailyBudget: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      defaultValue: null,
    },
    cpcBid: {
      type: DataTypes.DECIMAL(8, 2),
      defaultValue: 5.0,
    },
    totalSpend: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0.0,
    },
    // ── Performance Analytics ───────────────────────────────────────────────────
    impressions: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    clicks: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    ordersGenerated: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    revenueGenerated: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0.0,
    },
    // ── Notes ───────────────────────────────────────────────────────────────────
    ownerNote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    adminNote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "restaurant_ads",
    indexes: [
      { fields: ["restaurantId"] },
      { fields: ["status"] },
      { fields: ["endDate"] },
    ],
  },
);

export default RestaurantAd;
