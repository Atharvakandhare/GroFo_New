/**
 * notification.service.js
 * ──────────────────────────────────────────────────────────────────────────────
 * Central service for all push notification dispatch in GoFro.
 *
 * Flow for every notification:
 *  1. Look up the recipient's active FCM tokens (PushToken table)
 *  2. Check their NotificationPreference for the relevant channel
 *  3. Send via Firebase Admin Messaging (multicast, up to 500 tokens)
 *  4. Persist to NotificationHistory for in-app inbox
 *  5. Deactivate any tokens that FCM reports as invalid
 */

import admin from '../utils/firebase.js';
import {
  PushToken,
  NotificationPreference,
  NotificationHistory,
  User,
  Order,
  OrderItem,
  Store,
  Product,
} from '../../models/index.model.js';
import { Op } from 'sequelize';

// ─── Internal helpers ─────────────────────────────────────────────────────────

/**
 * Fetch (or lazily create) a user's notification preferences.
 */
async function getPrefs(userId) {
  const [prefs] = await NotificationPreference.findOrCreate({
    where: { userId },
    defaults: { userId },
  });
  return prefs;
}

/**
 * Fetch all active FCM tokens for a user.
 */
async function getActiveTokens(userId) {
  const rows = await PushToken.findAll({
    where: { userId, isActive: true },
    attributes: ['id', 'token'],
  });
  return rows;
}

/**
 * Deactivate tokens that FCM has marked invalid/unregistered.
 * @param {string[]} invalidTokens
 */
async function deactivateInvalidTokens(invalidTokens) {
  if (!invalidTokens.length) return;
  await PushToken.update(
    { isActive: false },
    { where: { token: { [Op.in]: invalidTokens } } }
  );
}

/**
 * Core dispatcher — sends to ALL active devices for a user if:
 *   a) they have at least one active push token
 *   b) their preference for `prefKey` is true
 *
 * @param {string}  userId   - Target user UUID
 * @param {string}  prefKey  - Key on NotificationPreference to check (null = always send)
 * @param {object}  payload  - { type, title, body, data }
 */
async function sendToUser(userId, prefKey, { type, title, body, data = {} }) {
  try {
    // 1. Check preference
    if (prefKey) {
      const prefs = await getPrefs(userId);
      if (!prefs[prefKey]) return; // user has disabled this channel
    }

    // 2. Always save to history (even if no push token — supports in-app inbox)
    await NotificationHistory.create({ userId, type, title, body, data });

    // 3. Get tokens
    const tokenRows = await getActiveTokens(userId);
    if (!tokenRows.length) return;

    const tokens = tokenRows.map((r) => r.token);

    // 4. Build FCM multicast message
    const message = {
      tokens,
      notification: { title, body },
      data: Object.fromEntries(
        Object.entries({ type, ...data }).map(([k, v]) => [k, String(v)])
      ),
      android: { priority: 'high' },
      apns: { headers: { 'apns-priority': '10' } },
      webpush: {
        headers: { Urgency: 'high' },
        notification: { title, body, icon: '/logo.png' },
      },
    };

    // 5. Send
    const response = await admin.messaging().sendEachForMulticast(message);

    // 6. Deactivate invalid tokens
    const invalid = [];
    response.responses.forEach((r, i) => {
      if (
        !r.success &&
        ['messaging/invalid-registration-token', 'messaging/registration-token-not-registered'].includes(
          r.error?.code
        )
      ) {
        invalid.push(tokens[i]);
      }
    });
    await deactivateInvalidTokens(invalid);
  } catch (err) {
    console.error(`[notification.service] sendToUser(${userId}) error:`, err.message);
  }
}

// ─── Typed notification helpers ───────────────────────────────────────────────

// ── Order lifecycle — Customer ────────────────────────────────────────────────

/**
 * Customer: order placed confirmation + Owner: new order alert
 */
export async function notifyOrderPlaced(order) {
  const orderNum = order.orderNumber || order.id;
  const amount = order.totalAmount;

  // → Customer
  await sendToUser(order.customerId, 'orderUpdates', {
    type: 'ORDER_PLACED',
    title: '✅ Order Placed!',
    body: `Your order #${orderNum} (₹${amount}) has been placed successfully.`,
    data: { orderId: order.id, orderNumber: orderNum },
  });

  // → Owner: find store owner
  const store = await Store.findByPk(order.storeId, { attributes: ['ownerId'] });
  if (store) {
    await sendToUser(store.ownerId, 'newOrders', {
      type: 'NEW_ORDER',
      title: '🛒 New Order Received!',
      body: `Order #${orderNum} — ₹${amount}. Tap to review and accept.`,
      data: { orderId: order.id, orderNumber: orderNum, storeId: order.storeId },
    });
  }
}

/**
 * Customer: status change notification (CONFIRMED, PACKED, READY, OUT_FOR_DELIVERY, DELIVERED, CANCELLED, REJECTED)
 */
const STATUS_META = {
  CONFIRMED: { emoji: '👍', label: 'Confirmed', prefKey: 'orderUpdates' },
  PACKED: { emoji: '📦', label: 'Packed', prefKey: 'orderUpdates' },
  READY: { emoji: '🏪', label: 'Ready for Pickup', prefKey: 'orderUpdates' },
  OUT_FOR_DELIVERY: { emoji: '🚚', label: 'Out for Delivery', prefKey: 'orderUpdates' },
  DELIVERED: { emoji: '🎉', label: 'Delivered', prefKey: 'orderUpdates' },
  CANCELLED: { emoji: '❌', label: 'Cancelled', prefKey: 'orderUpdates' },
  REJECTED: { emoji: '🚫', label: 'Rejected', prefKey: 'orderUpdates' },
};

const STATUS_BODIES = {
  CONFIRMED: (n) => `Your order #${n} has been confirmed by the store!`,
  PACKED: (n) => `Great news! Order #${n} is packed and ready to ship.`,
  READY: (n) => `Order #${n} is ready for pickup at the store.`,
  OUT_FOR_DELIVERY: (n) => `Order #${n} is on its way to you 🚴`,
  DELIVERED: (n) => `Order #${n} delivered! Enjoy your groceries 🛍️`,
  CANCELLED: (n) => `Order #${n} has been cancelled.`,
  REJECTED: (n) => `Order #${n} was rejected by the store.`,
};

export async function notifyOrderStatusChanged(order, newStatus) {
  const meta = STATUS_META[newStatus];
  if (!meta) return;

  const orderNum = order.orderNumber || order.id;

  await sendToUser(order.customerId, meta.prefKey, {
    type: `ORDER_${newStatus}`,
    title: `${meta.emoji} Order ${meta.label}`,
    body: STATUS_BODIES[newStatus]?.(orderNum) ?? `Order #${orderNum} status updated.`,
    data: { orderId: order.id, orderNumber: orderNum, status: newStatus },
  });
}

// ── Owner alerts ───────────────────────────────────────────────────────────────

/**
 * Owner: low stock or out-of-stock alert
 */
export async function notifyLowStock(ownerId, product, isOutOfStock = false) {
  const type = isOutOfStock ? 'OUT_OF_STOCK' : 'LOW_STOCK';
  const emoji = isOutOfStock ? '🚨' : '⚠️';
  const label = isOutOfStock ? 'Out of Stock' : 'Low Stock';

  await sendToUser(ownerId, 'stockAlerts', {
    type,
    title: `${emoji} ${label}: ${product.name}`,
    body: isOutOfStock
      ? `"${product.name}" is now out of stock. Restock soon to avoid missed orders.`
      : `"${product.name}" has only ${product.stock} ${product.stockUnit || 'units'} left.`,
    data: { productId: product.id, productName: product.name, stock: String(product.stock) },
  });
}

/**
 * Owner: payment received (for ONLINE / WALLET orders on delivery)
 */
export async function notifyPaymentReceived(ownerId, order) {
  const orderNum = order.orderNumber || order.id;
  await sendToUser(ownerId, 'paymentAlerts', {
    type: 'PAYMENT_RECEIVED',
    title: '💰 Payment Received',
    body: `Payment of ₹${order.totalAmount} received for order #${orderNum}.`,
    data: { orderId: order.id, orderNumber: orderNum, amount: String(order.totalAmount) },
  });
}

// ── Marketing broadcasts ───────────────────────────────────────────────────────

/**
 * Blast an offer to all customers who have ordered from a store.
 * @param {string} storeId
 * @param {object} offerDetails - { title, body, data? }
 */
export async function broadcastOffer(storeId, { title, body, data = {} }) {
  const customerIds = await getStoreCustomerIds(storeId);
  await Promise.all(
    customerIds.map((uid) =>
      sendToUser(uid, 'offersDiscounts', {
        type: 'OFFER',
        title,
        body,
        data: { storeId, ...data },
      })
    )
  );
}

/**
 * Notify customers who've ordered a product about a price change.
 * @param {string} productId
 * @param {number} oldPrice
 * @param {number} newPrice
 * @param {string} productName
 */
export async function notifyPriceChange(productId, oldPrice, newPrice, productName) {
  const customerIds = await getProductCustomerIds(productId);
  const direction = newPrice < oldPrice ? '📉 Price Drop' : '📈 Price Change';
  await Promise.all(
    customerIds.map((uid) =>
      sendToUser(uid, 'priceChanges', {
        type: 'PRICE_CHANGE',
        title: `${direction}: ${productName}`,
        body: `"${productName}" is now ₹${newPrice} (was ₹${oldPrice}).`,
        data: { productId, oldPrice: String(oldPrice), newPrice: String(newPrice) },
      })
    )
  );
}

/**
 * Notify customers who've ordered a product that it's back in stock.
 * @param {string} productId
 * @param {string} productName
 */
export async function notifyItemAvailable(productId, productName) {
  const customerIds = await getProductCustomerIds(productId);
  await Promise.all(
    customerIds.map((uid) =>
      sendToUser(uid, 'itemAvailability', {
        type: 'ITEM_AVAILABLE',
        title: '🟢 Back in Stock!',
        body: `"${productName}" is available again. Order now before it runs out!`,
        data: { productId, productName },
      })
    )
  );
}

// ── Targeting helpers ──────────────────────────────────────────────────────────

/**
 * Returns distinct customer IDs who've placed at least one order at the store.
 */
async function getStoreCustomerIds(storeId) {
  const orders = await Order.findAll({
    where: { storeId },
    attributes: ['customerId'],
    group: ['customerId'],
    raw: true,
  });
  return [...new Set(orders.map((o) => o.customerId))];
}

/**
 * Returns distinct customer IDs who've ordered a specific product.
 */
async function getProductCustomerIds(productId) {
  const items = await OrderItem.findAll({
    where: { productId },
    include: [{ model: Order, as: 'order', attributes: ['customerId'] }],
    raw: true,
  });
  return [...new Set(items.map((i) => i['order.customerId']).filter(Boolean))];
}

// ─── Daily summary (called by scheduler) ──────────────────────────────────────

/**
 * Send a daily order summary to an owner.
 * @param {string} ownerId
 * @param {object} stats - { storeId, storeName, totalOrders, totalRevenue, pendingOrders }
 */
export async function sendDailySummary(ownerId, stats) {
  await sendToUser(ownerId, 'dailySummary', {
    type: 'DAILY_SUMMARY',
    title: `📊 Daily Summary — ${stats.storeName}`,
    body: `Yesterday: ${stats.totalOrders} orders · ₹${stats.totalRevenue} revenue · ${stats.pendingOrders} pending.`,
    data: {
      storeId: stats.storeId,
      totalOrders: String(stats.totalOrders),
      totalRevenue: String(stats.totalRevenue),
      pendingOrders: String(stats.pendingOrders),
    },
  });
}

// Re-export helper for controller use
export { getPrefs };
