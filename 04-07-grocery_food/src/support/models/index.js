import Complaint from "./complaint.model.js";
import ComplaintMessage from "./complaintMessage.model.js";
import ReturnRequest from "./returnRequest.model.js";
import ReturnItem from "./returnItem.model.js";
import RefundTransaction from "./refundTransaction.model.js";
import ExchangeRequest from "./exchangeRequest.model.js";
import ModerationLog from "./moderationLog.model.js";

// ── Complaint Associations ───────────────────────────────────────────────────

// Complaint ↔ Messages (thread)
Complaint.hasMany(ComplaintMessage, {
  foreignKey: "complaintId",
  as: "messages",
  onDelete: "CASCADE",
});
ComplaintMessage.belongsTo(Complaint, {
  foreignKey: "complaintId",
  as: "complaint",
});

// ── Return Associations ──────────────────────────────────────────────────────

// ReturnRequest ↔ ReturnItems (line items)
ReturnRequest.hasMany(ReturnItem, {
  foreignKey: "returnRequestId",
  as: "items",
  onDelete: "CASCADE",
});
ReturnItem.belongsTo(ReturnRequest, {
  foreignKey: "returnRequestId",
  as: "returnRequest",
});

// ── Exchange Associations ────────────────────────────────────────────────────

// ExchangeRequest ↔ ReturnRequest (optional linked return)
ExchangeRequest.belongsTo(ReturnRequest, {
  foreignKey: "returnRequestId",
  as: "linkedReturn",
});
ReturnRequest.hasOne(ExchangeRequest, {
  foreignKey: "returnRequestId",
  as: "exchange",
});

export {
  Complaint,
  ComplaintMessage,
  ReturnRequest,
  ReturnItem,
  RefundTransaction,
  ExchangeRequest,
  ModerationLog,
};
