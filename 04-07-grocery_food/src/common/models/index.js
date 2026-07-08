import { sequelize } from "../config/database.js";

// --- Shared Models ---
import Address from "./address.model.js";
import Cart from "./cart.model.js";
import CartItem from "./cartItem.model.js";
import Order from "./order.model.js";
import OrderItem from "./orderItem.model.js";
import Review from "./review.model.js";
import User from "./user.model.js";
import UserEvent from "./userEvent.model.js";
import UserProfile from "./userProfile.model.js";

// --- Support Module Models ---
import {
  Complaint,
  ComplaintMessage,
  ReturnRequest,
  ReturnItem,
  RefundTransaction,
  ExchangeRequest,
  ModerationLog,
} from "../../support/models/index.js";

// ── Shared Associations ──────────────────────────────────────────────────────

// User ↔ Address
User.hasMany(Address, {
  foreignKey: "userId",
  as: "addresses",
  onDelete: "CASCADE",
});
Address.belongsTo(User, { foreignKey: "userId", as: "user" });

// User ↔ Cart
User.hasOne(Cart, { foreignKey: "userId", as: "cart" });
Cart.belongsTo(User, { foreignKey: "userId", as: "user" });

// Cart ↔ CartItem
Cart.hasMany(CartItem, {
  foreignKey: "cartId",
  as: "items",
  onDelete: "CASCADE",
});
CartItem.belongsTo(Cart, { foreignKey: "cartId", as: "cart" });

// CartItem ↔ Product / Dish

// Cart ↔ Store / Restaurant

// User ↔ Order
User.hasMany(Order, { foreignKey: "customerId", as: "orders" });
Order.belongsTo(User, { foreignKey: "customerId", as: "customer" });
Order.belongsTo(User, { foreignKey: "customerId", as: "user" }); // Restaurant alias

// Order ↔ OrderItem
Order.hasMany(OrderItem, {
  foreignKey: "orderId",
  as: "items",
  onDelete: "CASCADE",
});
Order.hasMany(OrderItem, {
  foreignKey: "orderId",
  as: "orderItems",
  onDelete: "CASCADE",
}); // Restaurant alias
OrderItem.belongsTo(Order, { foreignKey: "orderId", as: "order" });

// Order ↔ Store / Restaurant

// Order ↔ Address
Order.belongsTo(Address, { foreignKey: "addressId", as: "deliveryAddress" });
Address.hasMany(Order, { foreignKey: "addressId", as: "orders" });

// Order ↔ Driver
Order.belongsTo(User, { foreignKey: "driverId", as: "driver" });
User.hasMany(Order, { foreignKey: "driverId", as: "deliveries" });

// ── Support Module Cross-Model Associations ───────────────────────────────────────

// User ↔ Complaint
User.hasMany(Complaint, { foreignKey: "userId", as: "complaints" });
Complaint.belongsTo(User, { foreignKey: "userId", as: "user" });
Complaint.belongsTo(User, { foreignKey: "assignedTo", as: "assignedAgent" });

// Order ↔ Complaint
Order.hasMany(Complaint, { foreignKey: "orderId", as: "complaints" });
Complaint.belongsTo(Order, { foreignKey: "orderId", as: "order" });

// OrderItem ↔ Complaint
OrderItem.hasMany(Complaint, { foreignKey: "orderItemId", as: "complaints" });
Complaint.belongsTo(OrderItem, { foreignKey: "orderItemId", as: "orderItem" });

// ComplaintMessage ↔ User (sender)
ComplaintMessage.belongsTo(User, { foreignKey: "senderId", as: "sender" });
User.hasMany(ComplaintMessage, { foreignKey: "senderId", as: "supportMessages" });

// User ↔ ReturnRequest
User.hasMany(ReturnRequest, { foreignKey: "userId", as: "returnRequests" });
ReturnRequest.belongsTo(User, { foreignKey: "userId", as: "customer" });

// Order ↔ ReturnRequest
Order.hasMany(ReturnRequest, { foreignKey: "orderId", as: "returnRequests" });
ReturnRequest.belongsTo(Order, { foreignKey: "orderId", as: "order" });

// OrderItem ↔ ReturnItem
OrderItem.hasMany(ReturnItem, { foreignKey: "orderItemId", as: "returnItems" });
ReturnItem.belongsTo(OrderItem, { foreignKey: "orderItemId", as: "orderItem" });

// User ↔ RefundTransaction
User.hasMany(RefundTransaction, { foreignKey: "userId", as: "refunds" });
RefundTransaction.belongsTo(User, { foreignKey: "userId", as: "user" });

// Order ↔ RefundTransaction
Order.hasMany(RefundTransaction, { foreignKey: "orderId", as: "refunds" });
RefundTransaction.belongsTo(Order, { foreignKey: "orderId", as: "order" });

// User ↔ ExchangeRequest
User.hasMany(ExchangeRequest, { foreignKey: "userId", as: "exchangeRequests" });
ExchangeRequest.belongsTo(User, { foreignKey: "userId", as: "customer" });

// Order ↔ ExchangeRequest
Order.hasMany(ExchangeRequest, { foreignKey: "orderId", as: "exchangeRequests" });
ExchangeRequest.belongsTo(Order, { foreignKey: "orderId", as: "originalOrder" });

// OrderItem ↔ ExchangeRequest
OrderItem.hasMany(ExchangeRequest, { foreignKey: "orderItemId", as: "exchangeRequests" });
ExchangeRequest.belongsTo(OrderItem, { foreignKey: "orderItemId", as: "orderItem" });

// ModerationLog ↔ User (moderator)
ModerationLog.belongsTo(User, { foreignKey: "moderatorId", as: "moderator" });
User.hasMany(ModerationLog, { foreignKey: "moderatorId", as: "moderationActions" });

const syncDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log("✅ Connection has been established successfully.");
    try {
      await sequelize.query("CREATE EXTENSION IF NOT EXISTS vector;");
    } catch (e) {
      console.warn(
        "⚠️ pgvector extension not available. Semantic search features will be disabled.",
      );
    }

    await sequelize.sync({ alter: true });
    console.log("✅ Database synced successfully.");
  } catch (error) {
    console.error("❌ Unable to connect to the database:", error);
    throw error;
  }
};

export {
  sequelize,
  syncDatabase,
  User,
  Address,
  Cart,
  CartItem,
  Order,
  OrderItem,
  Review,
  UserEvent,
  UserProfile,
  // Support
  Complaint,
  ComplaintMessage,
  ReturnRequest,
  ReturnItem,
  RefundTransaction,
  ExchangeRequest,
  ModerationLog,
};
