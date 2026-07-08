/**
 * Scheduled Order Activation Service
 *
 * Runs every 60 seconds. For each SCHEDULED order:
 *   - If scheduledDate is within the next 5 minutes → promote to PENDING (restaurant sees it)
 *   - If restaurant is closed or not accepting at that time → cancel + notify customer
 */

import { Op } from "sequelize";
import { Order, OrderItem, User } from "../models/index.js";
import { Restaurant, Dish } from "../../restaurants/models/index.js";
import { Product, ProductVariant } from "../../grocery/models/index.js";
import { io } from "../../../app.js";

const ACTIVATION_WINDOW_MINUTES = 5; // How many minutes before scheduled time to activate

let isRunning = false;

const scheduledOrderService = {
  activateDueOrders: async () => {
    if (isRunning) return;
    isRunning = true;

    try {
      const now = new Date();
      // Window: activate orders scheduled between now and now + 5 minutes
      const windowEnd = new Date(
        now.getTime() + ACTIVATION_WINDOW_MINUTES * 60 * 1000,
      );

      const dueOrders = await Order.findAll({
        where: {
          status: "SCHEDULED",
          scheduledDate: {
            [Op.between]: [now, windowEnd],
          },
        },
        include: [
          { model: Restaurant, as: "restaurant" },
          { model: OrderItem, as: "orderItems" },
          { model: User, as: "customer", attributes: ["id", "name", "phone"] },
        ],
      });

      if (dueOrders.length === 0) return;

      console.log(
        `[SCHEDULED ORDER SERVICE] ${dueOrders.length} order(s) due for activation.`,
      );

      for (const order of dueOrders) {
        try {
          const restaurant = order.restaurant;
          const scheduledTime = new Date(order.scheduledDate);

          // ── Check if restaurant is open at scheduled time ──────────────
          const isOpen = checkRestaurantOpenAt(scheduledTime, restaurant);
          const isAccepting = restaurant?.isAcceptingOrders !== false;

          if (isOpen && isAccepting) {
            // ✅ Promote to PENDING — restaurant will now see it
            await order.update({ status: "PENDING" });

            console.log(
              `[SCHEDULED ORDER SERVICE] ✅ Order ${order.orderNumber} promoted → PENDING (restaurant: ${restaurant?.name})`,
            );

            // Notify the restaurant dashboard via socket (room = restaurantId)
            io?.to(`restaurant_${order.restaurantId}`).emit("new_order", {
              orderId: order.id,
              orderNumber: order.orderNumber,
              message: "A scheduled order is now active!",
            });
          } else {
            // ❌ Restaurant closed / not accepting — cancel and refund
            const cancelReason = !isOpen
              ? `Restaurant was closed at your scheduled time (${formatTime(scheduledTime)}). Your order has been automatically cancelled.`
              : `Restaurant stopped accepting orders at your scheduled time. Your order has been automatically cancelled.`;

            // Restore dish/product stock
            for (const item of order.orderItems || []) {
              if (item.dishId) {
                const dish = await Dish.findByPk(item.dishId);
                if (dish && dish.availableQuantity !== null) {
                  await dish.update({
                    availableQuantity:
                      parseFloat(dish.availableQuantity) +
                      parseFloat(item.quantity),
                    isAvailable: true,
                  });
                }
              } else if (item.productId) {
                const isVar = !!item.variantId;
                const ModelClass = isVar ? ProductVariant : Product;
                const refId = isVar ? item.variantId : item.productId;
                const ref = await ModelClass.findByPk(refId);
                if (ref) {
                  await ref.update({
                    stock: parseFloat(ref.stock) + parseFloat(item.quantity),
                    isAvailable: true,
                  });
                }
              }
            }

            // Refund loyalty points if any
            if (order.pointsRedeemed > 0 && order.userId) {
              const user = await User.findByPk(order.userId);
              if (user) {
                await user.update({
                  loyaltyPoints: user.loyaltyPoints + order.pointsRedeemed,
                });
              }
            }

            await order.update({
              status: "CANCELLED",
              cancelledAt: now,
              cancelReason,
            });

            console.log(
              `[SCHEDULED ORDER SERVICE] ❌ Order ${order.orderNumber} CANCELLED — restaurant unavailable at scheduled time.`,
            );

            // Push real-time notification to the customer's device
            // The mobile app listens on room = `user_${userId}`
            io?.to(`user_${order.customerId}`).emit("order_cancelled", {
              orderId: order.id,
              orderNumber: order.orderNumber,
              reason: cancelReason,
            });
          }
        } catch (orderErr) {
          console.error(
            `[SCHEDULED ORDER SERVICE] Error processing order ${order.orderNumber}:`,
            orderErr,
          );
        }
      }
    } catch (err) {
      console.error("[SCHEDULED ORDER SERVICE] Cycle error:", err);
    } finally {
      isRunning = false;
    }
  },

  init: (intervalMs = 60_000) => {
    console.log(
      `[SCHEDULED ORDER SERVICE] Initialized — checking every ${intervalMs / 1000}s for due scheduled orders.`,
    );

    // First check after 5 seconds (non-blocking startup)
    setTimeout(() => {
      scheduledOrderService
        .activateDueOrders()
        .catch((err) =>
          console.error("[SCHEDULED ORDER SERVICE] Initial check failed:", err),
        );
    }, 5000);

    setInterval(scheduledOrderService.activateDueOrders, intervalMs);
  },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Checks if the restaurant is open at a given Date object.
 * Mirrors isRestaurantOpenAt from the frontend timeUtils, but runs on the backend.
 */
function checkRestaurantOpenAt(targetDate, restaurant) {
  if (!restaurant) return false;
  if (restaurant.manualStatus === "OPEN") return true;
  if (restaurant.manualStatus === "CLOSED") return false;

  const targetMinutes = targetDate.getHours() * 60 + targetDate.getMinutes();

  const checkSlot = (oStr, cStr) => {
    if (!oStr || !cStr) return false;
    const [oH, oM] = oStr.split(":").map(Number);
    const [cH, cM] = cStr.split(":").map(Number);
    const openMin = oH * 60 + oM;
    const closeMin = cH * 60 + cM;
    if (closeMin > openMin) {
      return targetMinutes >= openMin && targetMinutes < closeMin;
    }
    return targetMinutes >= openMin || targetMinutes < closeMin; // overnight
  };

  const hours = restaurant.operationalHours;
  if (Array.isArray(hours) && hours.length > 0) {
    return hours.some((slot) => checkSlot(slot.open, slot.close));
  }

  return checkSlot(restaurant.openTime, restaurant.closeTime);
}

function formatTime(date) {
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export default scheduledOrderService;
