/**
 * notificationTest.controller.js
 * ──────────────────────────────────────────────────────────────────────────────
 * DEV-ONLY endpoint to manually trigger every notification type.
 * This lets you verify that FCM push notifications actually reach
 * a registered device without having to place a real order, etc.
 *
 * POST /notifications/test/trigger
 * Body: { type: string }
 *
 * Supported types:
 *   order_placed | order_status | low_stock | out_of_stock |
 *   payment_received | offer | price_change | item_available | daily_summary
 */

import {
  notifyOrderPlaced,
  notifyOrderStatusChanged,
  notifyLowStock,
  notifyPaymentReceived,
  broadcastOffer,
  notifyPriceChange,
  notifyItemAvailable,
  sendDailySummary,
} from '../shared/services/notification.service.js';

import { Store, Product, Order } from '../models/index.model.js';

// ─── Helper: build synthetic objects so we don't need real DB rows ─────────────

function fakeOrder(userId, storeId = null) {
  return {
    id: 'a70efda6-48fc-4f8a-b1fc-7e25c21e0e5c',
    orderNumber: 'TEST-001',
    totalAmount: 499,
    customerId: userId,
    storeId: storeId || '6e7eadac-5490-44a7-8c68-1f5ff738d378',
  };
}

function fakeProduct() {
  return {
    id: '8e9b05f1-7bec-47a6-aa27-1fac011c8b86',
    name: 'Organic Tomatoes (Test)',
    stock: 3,
    stockUnit: 'kg',
  };
}

// ─── Controller ───────────────────────────────────────────────────────────────

export const triggerTestNotification = async (req, res) => {
  const { type } = req.body;
  const userId = req.user.id;

  if (!type) {
    return res.status(400).json({ success: false, message: '`type` is required.' });
  }

  try {
    switch (type) {

      // ── Customer: order placed (also notifies store owner if store found) ──
      case 'order_placed': {
        // Try to find a real store for the owner notification, fall back to fake
        const store = await Store.findOne({ where: { ownerId: userId } });
        const order = fakeOrder(userId, store?.id);
        await notifyOrderPlaced(order);
        break;
      }

      // ── Customer: each order status transition ─────────────────────────────
      case 'order_confirmed':
        await notifyOrderStatusChanged(fakeOrder(userId), 'CONFIRMED');
        break;
      case 'order_packed':
        await notifyOrderStatusChanged(fakeOrder(userId), 'PACKED');
        break;
      case 'order_ready':
        await notifyOrderStatusChanged(fakeOrder(userId), 'READY');
        break;
      case 'order_out_for_delivery':
        await notifyOrderStatusChanged(fakeOrder(userId), 'OUT_FOR_DELIVERY');
        break;
      case 'order_delivered':
        await notifyOrderStatusChanged(fakeOrder(userId), 'DELIVERED');
        break;
      case 'order_cancelled':
        await notifyOrderStatusChanged(fakeOrder(userId), 'CANCELLED');
        break;
      case 'order_rejected':
        await notifyOrderStatusChanged(fakeOrder(userId), 'REJECTED');
        break;

      // ── Owner: low / out-of-stock alert ────────────────────────────────────
      case 'low_stock':
        await notifyLowStock(userId, fakeProduct(), false);
        break;
      case 'out_of_stock':
        await notifyLowStock(userId, fakeProduct(), true);
        break;

      // ── Owner: payment received ─────────────────────────────────────────────
      case 'payment_received':
        await notifyPaymentReceived(userId, fakeOrder(userId));
        break;

      // ── Owner: blast offer to store customers ──────────────────────────────
      case 'offer': {
        const store = await Store.findOne({ where: { ownerId: userId } });
        if (!store) {
          return res.status(404).json({
            success: false,
            message: 'No store found for your account. Create a store first.',
          });
        }
        await broadcastOffer(store.id, {
          title: '🎉 Test Offer — 20% Off!',
          body: 'This is a test broadcast. Shop now and save big!',
        });
        break;
      }

      // ── Owner: price change ────────────────────────────────────────────────
      case 'price_change': {
        const store = await Store.findOne({ where: { ownerId: userId } });
        const product = store
          ? await Product.findOne({ where: { storeId: store.id } })
          : null;
        await notifyPriceChange(
          product?.id || 'test-product-001',
          150,
          120,
          product?.name || 'Test Product'
        );
        break;
      }

      // ── Owner: item back in stock ──────────────────────────────────────────
      case 'item_available': {
        const store = await Store.findOne({ where: { ownerId: userId } });
        const product = store
          ? await Product.findOne({ where: { storeId: store.id } })
          : null;
        await notifyItemAvailable(
          product?.id || 'test-product-001',
          product?.name || 'Test Product'
        );
        break;
      }

      // ── Owner: daily summary ───────────────────────────────────────────────
      case 'daily_summary': {
        const store = await Store.findOne({ where: { ownerId: userId } });
        await sendDailySummary(userId, {
          storeId: store?.id || 'test-store-001',
          storeName: store?.name || 'Your Test Store',
          totalOrders: 12,
          totalRevenue: 4850,
          pendingOrders: 3,
        });
        break;
      }

      default:
        return res.status(400).json({
          success: false,
          message: `Unknown type "${type}". Valid types: order_placed, order_confirmed, order_packed, order_ready, order_out_for_delivery, order_delivered, order_cancelled, order_rejected, low_stock, out_of_stock, payment_received, offer, price_change, item_available, daily_summary`,
        });
    }

    return res.status(200).json({
      success: true,
      message: `Test notification "${type}" triggered. Check your device & inbox.`,
    });

  } catch (err) {
    console.error('[triggerTestNotification]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};
