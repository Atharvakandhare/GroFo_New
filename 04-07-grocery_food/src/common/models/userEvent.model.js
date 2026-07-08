import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

/**
 * UserEvent — append-only behavioral event log.
 *
 * Every meaningful user interaction is recorded here. The table is
 * intentionally write-heavy and read-rarely; a background job reads
 * it periodically to compute the UserProfile materialization.
 */
const UserEvent = sequelize.define(
  "UserEvent",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "users", key: "id" },
      onDelete: "CASCADE",
      comment: "The user who triggered this event.",
    },
    eventType: {
      type: DataTypes.ENUM(
        "VIEW_PRODUCT",
        "ADD_TO_CART",
        "REMOVE_FROM_CART",
        "PURCHASE",
        "SEARCH",
        "SCROLL_PAST",
        "DASHBOARD_OPEN",
      ),
      allowNull: false,
    },
    productId: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Product UUID (stringified) — null for non-product events.",
    },
    category: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Category name snapshot at event time.",
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: {},
      comment:
        "Free-form payload: price, timeSpentMs, sessionId, searchQuery, etc.",
    },
  },
  {
    tableName: "user_events",
    timestamps: true,
    updatedAt: false, // append-only — no need for updatedAt
    indexes: [
      { fields: ["userId"] },
      { fields: ["eventType"] },
      { fields: ["productId"] },
      { fields: ["createdAt"] },
    ],
  },
);

export default UserEvent;
