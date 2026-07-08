/**
 * notification.controller.js
 * ──────────────────────────────────────────────────────────────────────────────
 * Handles all notification-related REST endpoints.
 *
 * Routes (mounted at /api/notifications):
 *   POST   /token              ← register a push token
 *   GET    /preferences        ← get current user's preferences
 *   PATCH  /preferences        ← update preferences
 *   GET    /history            ← paginated inbox
 *   PATCH  /:id/read           ← mark one notification read
 *   PATCH  /read-all           ← mark all notifications read
 *   POST   /offer              ← OWNER: blast offer to store customers
 *   POST   /price-change       ← OWNER: price change alert
 *   POST   /stock-back         ← OWNER: back-in-stock alert
 */

import {
  PushToken,
  NotificationPreference,
  NotificationHistory,
  Store,
  Product,
} from '../models/index.model.js';
import {
  getPrefs,
  broadcastOffer,
  notifyPriceChange,
  notifyItemAvailable,
} from '../shared/services/notification.service.js';
import { Op } from 'sequelize';

// ─── Push Token Registration ──────────────────────────────────────────────────

/**
 * POST /api/notifications/token
 * Body: { token, platform? }
 *
 * Upserts the FCM token for the current user + device.
 * If the same token is already registered to another user (device hand-off),
 * it is reassigned to the current user.
 */
export const registerToken = async (req, res) => {
  try {
    const { token, platform = 'web' } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, message: '`token` is required.' });
    }

    const [row, created] = await PushToken.upsert(
      {
        token,
        userId: req.user.id,
        platform,
        isActive: true,
        lastUsedAt: new Date(),
      },
      { conflictFields: ['token'], returning: true }
    );

    return res.status(created ? 201 : 200).json({
      success: true,
      message: created ? 'Push token registered.' : 'Push token refreshed.',
      tokenId: row?.id,
    });
  } catch (err) {
    console.error('[registerToken]', err);
    return res.status(500).json({ success: false, message: 'Failed to register token.', error: err.message });
  }
};

// ─── Preferences ─────────────────────────────────────────────────────────────

/**
 * GET /api/notifications/preferences
 * Returns the current user's notification preference flags.
 * Creates a default row if one doesn't exist yet.
 */
export const getPreferences = async (req, res) => {
  try {
    const prefs = await getPrefs(req.user.id);
    return res.status(200).json({ success: true, preferences: prefs });
  } catch (err) {
    console.error('[getPreferences]', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch preferences.', error: err.message });
  }
};

/**
 * PATCH /api/notifications/preferences
 * Body (all fields optional):
 *   { orderUpdates, offersDiscounts, priceChanges, itemAvailability,
 *     newOrders, stockAlerts, paymentAlerts, dailySummary }
 */
export const updatePreferences = async (req, res) => {
  const ALLOWED = [
    'orderUpdates', 'offersDiscounts', 'priceChanges', 'itemAvailability',
    'newOrders', 'stockAlerts', 'paymentAlerts', 'dailySummary',
  ];

  try {
    const updates = {};
    for (const key of ALLOWED) {
      if (typeof req.body[key] === 'boolean') updates[key] = req.body[key];
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, message: 'No valid preference fields provided.' });
    }

    const [prefs] = await NotificationPreference.findOrCreate({
      where: { userId: req.user.id },
      defaults: { userId: req.user.id },
    });

    await prefs.update(updates);

    return res.status(200).json({ success: true, message: 'Preferences updated.', preferences: prefs });
  } catch (err) {
    console.error('[updatePreferences]', err);
    return res.status(500).json({ success: false, message: 'Failed to update preferences.', error: err.message });
  }
};

// ─── Notification History (Inbox) ─────────────────────────────────────────────

/**
 * GET /api/notifications/history
 * Query: ?page=1&limit=20&unreadOnly=true
 */
export const getHistory = async (req, res) => {
  try {
    const { page = 1, limit = 20, unreadOnly = 'false' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { userId: req.user.id };
    if (unreadOnly === 'true') where.isRead = false;

    const { rows: notifications, count } = await NotificationHistory.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset,
      order: [['sentAt', 'DESC']],
    });

    const unreadCount = await NotificationHistory.count({
      where: { userId: req.user.id, isRead: false },
    });

    return res.status(200).json({
      success: true,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / parseInt(limit)),
      unreadCount,
      notifications,
    });
  } catch (err) {
    console.error('[getHistory]', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch notifications.', error: err.message });
  }
};

/**
 * PATCH /api/notifications/:id/read
 * Marks a single notification as read (must belong to current user).
 */
export const markRead = async (req, res) => {
  try {
    const notification = await NotificationHistory.findOne({
      where: { id: req.params.id, userId: req.user.id },
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    await notification.update({ isRead: true });
    return res.status(200).json({ success: true, message: 'Marked as read.' });
  } catch (err) {
    console.error('[markRead]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};

/**
 * PATCH /api/notifications/read-all
 * Marks ALL unread notifications of the current user as read.
 */
export const markAllRead = async (req, res) => {
  try {
    const [count] = await NotificationHistory.update(
      { isRead: true },
      { where: { userId: req.user.id, isRead: false } }
    );

    return res.status(200).json({ success: true, message: `${count} notification(s) marked as read.` });
  } catch (err) {
    console.error('[markAllRead]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};

// ─── Owner / Admin Marketing Sends ───────────────────────────────────────────

/**
 * POST /api/notifications/offer
 * OWNER only. Blasts a promotional offer to all customers who've ordered from this store.
 * Body: { title, body, data? }
 */
export const sendOffer = async (req, res) => {
  try {
    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    if (!store) {
      return res.status(404).json({ success: false, message: 'Store not found.' });
    }

    const { title, body, data = {} } = req.body;
    if (!title || !body) {
      return res.status(400).json({ success: false, message: '`title` and `body` are required.' });
    }

    // Fire-and-forget — could be many users
    broadcastOffer(store.id, { title, body, data }).catch((e) =>
      console.error('[sendOffer] broadcast error:', e.message)
    );

    return res.status(202).json({ success: true, message: 'Offer broadcast queued.' });
  } catch (err) {
    console.error('[sendOffer]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};

/**
 * POST /api/notifications/price-change
 * OWNER only. Notifies customers who've ordered a product about its new price.
 * Body: { productId, oldPrice, newPrice }
 */
export const sendPriceChangeAlert = async (req, res) => {
  try {
    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    if (!store) return res.status(404).json({ success: false, message: 'Store not found.' });

    const { productId, oldPrice, newPrice } = req.body;
    if (!productId || oldPrice == null || newPrice == null) {
      return res.status(400).json({ success: false, message: '`productId`, `oldPrice`, and `newPrice` are required.' });
    }

    const product = await Product.findOne({ where: { id: productId, storeId: store.id } });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found in your store.' });

    notifyPriceChange(productId, oldPrice, newPrice, product.name).catch((e) =>
      console.error('[sendPriceChangeAlert] error:', e.message)
    );

    return res.status(202).json({ success: true, message: 'Price change notification queued.' });
  } catch (err) {
    console.error('[sendPriceChangeAlert]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};

/**
 * POST /api/notifications/stock-back
 * OWNER only. Notifies customers who've ordered a product that it's back in stock.
 * Body: { productId }
 */
export const sendStockBackAlert = async (req, res) => {
  try {
    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    if (!store) return res.status(404).json({ success: false, message: 'Store not found.' });

    const { productId } = req.body;
    if (!productId) return res.status(400).json({ success: false, message: '`productId` is required.' });

    const product = await Product.findOne({ where: { id: productId, storeId: store.id } });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found in your store.' });

    notifyItemAvailable(productId, product.name).catch((e) =>
      console.error('[sendStockBackAlert] error:', e.message)
    );

    return res.status(202).json({ success: true, message: 'Stock-back notification queued.' });
  } catch (err) {
    console.error('[sendStockBackAlert]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};