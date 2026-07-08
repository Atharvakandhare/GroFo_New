import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

/**
 * ComplaintMessage
 * ────────────────
 * Represents a single message in a complaint's conversation thread.
 * Supports customer ↔ agent communication, internal agent notes,
 * and bot/automated messages.
 */
const ComplaintMessage = sequelize.define(
  "ComplaintMessage",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    complaintId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "complaints", key: "id" },
      onDelete: "CASCADE",
    },
    senderId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "users", key: "id" },
      onDelete: "SET NULL",
      comment: "Null for BOT messages",
    },
    senderRole: {
      type: DataTypes.ENUM("CUSTOMER", "AGENT", "ADMIN", "BOT"),
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    attachments: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
      comment: "URLs of images/files attached to this message",
    },
    isInternal: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "Internal note — hidden from the customer",
    },
    readAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "When the recipient acknowledged this message",
    },
  },
  {
    tableName: "complaint_messages",
    timestamps: true,
  }
);

export default ComplaintMessage;
