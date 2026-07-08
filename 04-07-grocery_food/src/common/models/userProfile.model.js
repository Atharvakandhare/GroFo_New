import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

/**
 * UserProfile — materialized behavior profile for each user.
 *
 * This table is recomputed by the background profile-compute job every 30 min.
 * It is the primary source of truth for recommendation and dashboard engines.
 * Never write to this table directly from request handlers; only the compute
 * job should upsert rows here.
 */
const UserProfile = sequelize.define(
  "UserProfile",
  {
    userId: {
      type: DataTypes.UUID,
      primaryKey: true,
      references: { model: "users", key: "id" },
      onDelete: "CASCADE",
      comment: "1-to-1 with Users.",
    },

    /**
     * { dairy: 12, vegetables: 9, snacks: 3 }
     * Purchase count per category name (case-normalised).
     */
    categoryFrequency: {
      type: DataTypes.JSONB,
      defaultValue: {},
    },

    /**
     * { 'product-uuid': 0.91, ... }
     * Recency-weighted affinity score per product.
     * Formula: (purchaseCount × 0.5) + (viewCount × 0.2) + (recencyScore × 0.3)
     * recencyScore = 1 / (1 + daysSinceLastInteraction)
     */
    productAffinity: {
      type: DataTypes.JSONB,
      defaultValue: {},
    },

    /**
     * {
     *   preferredDays:          ['saturday', 'sunday'],
     *   preferredTimeOfDay:     'morning',   // morning | afternoon | evening | night
     *   avgDaysBetweenOrders:   6.5,
     *   lastOrderDate:          '2026-04-15',
     * }
     */
    shoppingPatterns: {
      type: DataTypes.JSONB,
      defaultValue: {},
    },

    /**
     * { 'milk': ['bread', 'eggs', 'butter'], 'chicken': ['onions', 'tomatoes'] }
     * Products that frequently appear together in the same order as the key.
     */
    coOccurrences: {
      type: DataTypes.JSONB,
      defaultValue: {},
    },

    lastComputedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "Timestamp of the last profile computation run.",
    },
  },
  {
    tableName: "user_profiles",
    timestamps: false, // managed manually via lastComputedAt
  },
);

export default UserProfile;
