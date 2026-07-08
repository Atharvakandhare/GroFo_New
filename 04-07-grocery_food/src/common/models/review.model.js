import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const Review = sequelize.define(
  "Review",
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
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "products", key: "id" },
      onDelete: "CASCADE",
    },
    storeId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "stores", key: "id" },
      onDelete: "CASCADE",
    },
    restaurantId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "restaurants", key: "id" },
      onDelete: "CASCADE",
    },
    orderId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "orders", key: "id" },
      onDelete: "SET NULL",
    },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 1, max: 5 },
    },
    comment: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    // Restaurant-specific fields
    restaurantRating: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: { min: 1, max: 5 },
    },
    restaurantComment: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    restaurantReply: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    restaurantRepliedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    driverRating: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: { min: 0, max: 5 },
      defaultValue: 0,
    },
    driverComment: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    reply: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    images: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
    },

    // ── Moderation ───────────────────────────────────────────────────────────
    isApproved: {
      type: DataTypes.BOOLEAN,
      allowNull: true,         // null = pending moderation, true = approved, false = rejected
      defaultValue: null,
      comment: "null=awaiting moderation | true=published | false=rejected/hidden",
    },
    isHidden: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "Hidden from public view (flagged or rejected by moderator)",
    },
    moderationReason: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "Reason provided by moderator when rejecting or flagging this review",
    },
  },
  {
    tableName: "reviews",
    timestamps: true,
  },
);

export default Review;
