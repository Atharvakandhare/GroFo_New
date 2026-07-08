import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

/**
 * Complaint
 * ─────────
 * Core support ticket entity. Tracks the full lifecycle of a customer
 * grievance from creation through resolution and satisfaction rating.
 *
 * SLA deadlines are auto-assigned based on priority:
 *   CRITICAL → 4h | HIGH → 12h | MEDIUM → 48h | LOW → 72h
 */
const Complaint = sequelize.define(
  "Complaint",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    // ── Identification ───────────────────────────────────────────────────────
    ticketNumber: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false,
      comment: "Human-readable ticket ID, e.g. TKT-A1B2C3",
    },

    // ── Actors ───────────────────────────────────────────────────────────────
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "users", key: "id" },
      onDelete: "CASCADE",
      comment: "Customer who raised the complaint",
    },
    assignedTo: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "users", key: "id" },
      onDelete: "SET NULL",
      comment: "Admin / support agent assigned to this ticket",
    },

    // ── Context ───────────────────────────────────────────────────────────────
    orderId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "orders", key: "id" },
      onDelete: "SET NULL",
    },
    orderItemId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "order_items", key: "id" },
      onDelete: "SET NULL",
      comment: "Specific item being complained about (if applicable)",
    },

    // ── Classification ────────────────────────────────────────────────────────
    category: {
      type: DataTypes.ENUM(
        "WRONG_ITEM",
        "MISSING_ITEM",
        "DAMAGED_ITEM",
        "LATE_DELIVERY",
        "NOT_DELIVERED",
        "PAYMENT_ISSUE",
        "RUDE_BEHAVIOR",
        "FOOD_QUALITY",
        "EXPIRED_PRODUCT",
        "QUANTITY_MISMATCH",
        "PACKAGING_ISSUE",
        "APP_ISSUE",
        "OTHER"
      ),
      allowNull: false,
    },
    channel: {
      type: DataTypes.ENUM("APP", "WEBSITE", "WHATSAPP", "PHONE", "EMAIL"),
      defaultValue: "APP",
      comment: "Channel through which the complaint was raised",
    },
    priority: {
      type: DataTypes.ENUM("LOW", "MEDIUM", "HIGH", "CRITICAL"),
      defaultValue: "MEDIUM",
    },

    // ── Content ───────────────────────────────────────────────────────────────
    subject: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: "Short title / subject of the complaint",
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    evidence: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
      comment: "URLs of uploaded evidence images/videos",
    },

    // ── Status ────────────────────────────────────────────────────────────────
    status: {
      type: DataTypes.ENUM(
        "OPEN",
        "UNDER_REVIEW",
        "AWAITING_CUSTOMER",
        "ESCALATED",
        "RESOLVED",
        "CLOSED",
        "REJECTED"
      ),
      defaultValue: "OPEN",
    },

    // ── Resolution ────────────────────────────────────────────────────────────
    resolution: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Admin resolution note visible to customer",
    },
    resolutionType: {
      type: DataTypes.ENUM(
        "REFUND",
        "EXCHANGE",
        "WALLET_CREDIT",
        "REPLACEMENT",
        "APOLOGY",
        "NO_ACTION"
      ),
      allowNull: true,
    },
    internalNote: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Internal note — not visible to the customer",
    },

    // ── SLA ───────────────────────────────────────────────────────────────────
    slaDeadline: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "Auto-set based on priority. CRITICAL=4h, HIGH=12h, MEDIUM=48h, LOW=72h",
    },
    slaBreached: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },

    // ── Timestamps ────────────────────────────────────────────────────────────
    resolvedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    closedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    // ── Post-resolution feedback ──────────────────────────────────────────────
    satisfactionRating: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: { min: 1, max: 5 },
      comment: "Customer satisfaction rating after resolution",
    },
    satisfactionComment: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "complaints",
    timestamps: true,
    hooks: {
      beforeValidate: (complaint) => {
        if (!complaint.ticketNumber) {
          complaint.ticketNumber = "TKT-" + Date.now().toString(36).toUpperCase();
        }
      },
    },
  }
);

export default Complaint;
