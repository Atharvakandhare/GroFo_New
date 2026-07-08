import {
  Product,
  ProductVariant,
  Store,
  DeliverySlot,
  PickupPoint,
} from "../../grocery/models/index.js";
import {
  Restaurant,
  Dish,
  Coupon,
  CouponUsage,
} from "../../restaurants/models/index.js";

import {
  sequelize,
  Order,
  OrderItem,
  Cart,
  CartItem,
  Address,
  User,
} from "../models/index.js";

import { calculateOrderBreakdown } from "../utils/orderCalculations.js";
import { Op } from "sequelize";
import { trackEvent, EVENTS } from "../services/behaviorTracking.service.js";

// ─── SLA config ──────────────────────────────────────────────────────────────
// How many minutes the owner has to confirm + pack an order before SLA breach
const SLA_MINUTES = 30;

// ─── Place Order ──────────────────────────────────────────────────────────────
export const placeOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      addressId: bodyAddressId,
      deliveryAddressId,
      paymentMethod = "COD",
      notes,
      scheduledDate,
      scheduledSlotId,
      deliveryDropType = "HOME_DOOR",
      pickupPointId,
      deliveryInstructions,
      discountAmount = 0,
      couponCode = null,
      orderItems: bodyOrderItems,
    } = req.body;

    const addressId = bodyAddressId || deliveryAddressId;

    // Validate delivery drop type requirements
    if (deliveryDropType === "PICKUP_POINT" && !pickupPointId) {
      return res.status(400).json({
        success: false,
        message:
          "pickupPointId is required when deliveryDropType is PICKUP_POINT.",
      });
    }

    if (scheduledSlotId) {
      const slot = await DeliverySlot.findByPk(scheduledSlotId);
      if (!slot || !slot.isActive) {
        return res.status(400).json({
          success: false,
          message: "Invalid or inactive delivery slot selected.",
        });
      }
    }

    // Guard: reject if scheduled time is already in the past
    const scheduledFor = req.body.scheduledFor || null;
    if (scheduledFor) {
      const scheduledDate = new Date(scheduledFor);
      if (isNaN(scheduledDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid scheduledFor datetime value.",
        });
      }
      if (scheduledDate < new Date()) {
        return res.status(400).json({
          success: false,
          message: "Scheduled time cannot be in the past.",
        });
      }
    }

    let itemsToProcess = [];
    let restaurantId = req.body.restaurantId || null;
    let storeId = req.body.storeId || null;

    if (bodyOrderItems && bodyOrderItems.length > 0) {
      // 1. Process items from request body (Unified App/Restaurant App)
      for (const item of bodyOrderItems) {
        let dbItem = null;
        let itemType = "product";

        if (item.dishId) {
          dbItem = await Dish.findByPk(item.dishId);
          itemType = "dish";
        } else if (item.productId) {
          if (item.variantId) {
            dbItem = await ProductVariant.findByPk(item.variantId, {
              include: [{ model: Product, as: "product" }],
            });
            itemType = "variant";
          } else {
            dbItem = await Product.findByPk(item.productId);
            itemType = "product";
          }
        }

        if (!dbItem) {
          await t.rollback();
          return res.status(400).json({
            success: false,
            message: `Item with ID ${item.dishId || item.productId} not found.`,
          });
        }

        // Availability check
        if (!dbItem.isAvailable) {
          await t.rollback();
          return res.status(400).json({
            success: false,
            message: `Item "${dbItem.name}" is no longer available.`,
          });
        }

        // Stock check
        const stock =
          itemType === "dish" ? dbItem.availableQuantity : dbItem.stock;
        if (stock !== null && parseFloat(stock) < parseFloat(item.quantity)) {
          await t.rollback();
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for "${dbItem.name}". Only ${stock} left.`,
          });
        }

        itemsToProcess.push({
          ...item,
          dbItem,
          itemType,
          priceSnapshot:
            item.unitPrice ||
            (item.portionType === "HALF" ? dbItem.halfPrice : dbItem.price) ||
            dbItem.discountedPrice ||
            dbItem.price,
          name: dbItem.name,
          imageUrl:
            dbItem.imageUrl || (dbItem.images ? dbItem.images[0] : null),
        });
      }
    } else {
      // 2. Process items from database Cart (Grocery/Legacy App)
      const cart = await Cart.findOne({
        where: { userId: req.user.id },
        include: [
          {
            model: CartItem,
            as: "items",
            include: [
              { model: Product, as: "product" },
              { model: ProductVariant, as: "variant" },
              { model: Dish, as: "dish" },
            ],
          },
        ],
      });

      if (!cart || !cart.items || cart.items.length === 0) {
        await t.rollback();
        return res
          .status(400)
          .json({ success: false, message: "Your cart is empty." });
      }

      restaurantId = cart.restaurantId;
      storeId = cart.storeId;

      for (const item of cart.items) {
        const refItem = item.variant || item.dish || item.product;
        if (!refItem || !refItem.isAvailable) {
          await t.rollback();
          return res.status(400).json({
            success: false,
            message: `Item "${refItem?.name || "unknown"}" is no longer available.`,
          });
        }

        const stock = item.dish ? refItem.availableQuantity : refItem.stock;
        if (stock !== null && parseFloat(stock) < parseFloat(item.quantity)) {
          await t.rollback();
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for "${refItem.name}". Only ${stock} left.`,
          });
        }

        itemsToProcess.push({
          dishId: item.dishId,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          priceSnapshot: item.priceSnapshot,
          dbItem: refItem,
          itemType: item.dish ? "dish" : item.variant ? "variant" : "product",
          name: refItem.name,
          imageUrl:
            refItem.imageUrl || (refItem.images ? refItem.images[0] : null),
        });
      }
    }

    // Validate address
    let address = null;
    if (addressId) {
      address = await Address.findOne({
        where: { id: addressId, userId: req.user.id },
      });
      if (!address) {
        await t.rollback();
        return res
          .status(400)
          .json({ success: false, message: "Invalid delivery address." });
      }
    }

    const { pointsToRedeem = 0 } = req.body;
    const user = await User.findByPk(req.user.id, { transaction: t });

    if (pointsToRedeem > 0) {
      if (user.loyaltyPoints < pointsToRedeem) {
        await t.rollback();
        return res
          .status(400)
          .json({ success: false, message: "Insufficient loyalty points." });
      }
      // Deduct points immediately
      await user.update(
        { loyaltyPoints: user.loyaltyPoints - pointsToRedeem },
        { transaction: t },
      );
    }

    // Calculate totals
    const rawSubtotal = itemsToProcess.reduce(
      (sum, item) => sum + parseFloat(item.priceSnapshot) * item.quantity,
      0,
    );
    const breakdown = calculateOrderBreakdown(rawSubtotal);

    // Points logic
    const REDEMPTION_VALUE = 0.5; // 1 point = 0.5 rupee
    const EARN_RATE = 0.1; // 10% of subtotal earned as points
    const pointsDiscount = pointsToRedeem * REDEMPTION_VALUE;
    const earnedPoints = Math.floor(rawSubtotal * EARN_RATE);

    // SLA deadline starts from placement — owner has SLA_MINUTES to confirm + pack
    const slaDeadline = new Date(Date.now() + SLA_MINUTES * 60 * 1000);

    // --- Coupon Usage Logic ---
    let validatedCoupon = null;
    if (couponCode) {
      validatedCoupon = await Coupon.findOne({
        where: {
          code: couponCode.trim().toUpperCase(),
          ...(restaurantId ? { restaurantId } : {}),
        },
        transaction: t,
      });

      if (validatedCoupon) {
        // Validation: Max total uses
        if (
          validatedCoupon.maxUses !== null &&
          validatedCoupon.usedCount >= validatedCoupon.maxUses
        ) {
          await t.rollback();
          return res.status(400).json({
            success: false,
            message: "This coupon has reached its maximum usage limit.",
          });
        }

        // Validation: Max uses per user
        if (validatedCoupon.maxUsesPerUser !== null) {
          const userUsageCount = await CouponUsage.count({
            where: { couponId: validatedCoupon.id, userId: req.user.id },
            transaction: t,
          });
          if (userUsageCount >= validatedCoupon.maxUsesPerUser) {
            await t.rollback();
            return res.status(400).json({
              success: false,
              message: `You have already used this coupon ${validatedCoupon.maxUsesPerUser} time(s).`,
            });
          }
        }

        // Increment usage count on the main coupon record
        await validatedCoupon.increment("usedCount", { by: 1, transaction: t });
      }
    }

    const finalTotal = Math.max(
      0,
      parseFloat(breakdown.totalAmount) -
        parseFloat(discountAmount) -
        pointsDiscount,
    );

    // Create order
    const order = await Order.create(
      {
        customerId: req.user.id,
        userId: req.user.id,
        storeId,
        restaurantId: restaurantId || "00000000-0000-0000-0000-000000000000", // Fallback for mandatory field
        addressId: address?.id || null,
        deliveryAddressId:
          address?.id || "00000000-0000-0000-0000-000000000000",
        paymentMethod,
        subtotal: breakdown.subtotal,
        itemTotal: breakdown.subtotal,
        deliveryFee: breakdown.deliveryFee,
        gst: breakdown.gst,
        handlingFee: breakdown.handlingFee,
        marginalCharges: breakdown.marginalCharges,
        commission: breakdown.commission,
        otherCharges: breakdown.otherCharges,
        discount: parseFloat(discountAmount) + pointsDiscount,
        totalAmount: finalTotal,
        grandTotal: finalTotal,
        earnedPoints: earnedPoints,
        pointsRedeemed: pointsToRedeem,
        notes:
          couponCode || pointsToRedeem > 0
            ? `${couponCode ? `Coupon: ${couponCode}. ` : ""}${pointsToRedeem > 0 ? `Points used: ${pointsToRedeem}. ` : ""}${notes || ""}`
            : notes,
        slaDeadline,
        // If scheduled, hold in SCHEDULED state — restaurant won't see it until 5 mins before
        status: scheduledFor ? "SCHEDULED" : "PENDING",
        scheduledDate: scheduledFor ? scheduledFor : scheduledDate || null,
        scheduledSlotId: scheduledSlotId || null,
        deliveryDropType,
        pickupPointId: pickupPointId || null,
        deliveryInstructions: deliveryInstructions || null,
        pickupOtp: Math.floor(1000 + Math.random() * 9000).toString(),
        driverPickupOtp: Math.floor(1000 + Math.random() * 9000).toString(),
      },
      { transaction: t },
    );

    // Record Coupon Usage for this specific user/order
    if (validatedCoupon) {
      await CouponUsage.create(
        {
          couponId: validatedCoupon.id,
          userId: req.user.id,
          orderId: order.id,
          discountApplied: parseFloat(discountAmount) || 0,
        },
        { transaction: t },
      );
    }

    // Create order items + deduct stock
    const orderItemsToCreate = itemsToProcess.map((item) => {
      return {
        orderId: order.id,
        productId: item.productId || null,
        dishId: item.dishId || null,
        variantId:
          item.variantId &&
          item.variantId !== "base" &&
          item.variantId !== "half"
            ? item.variantId
            : null,
        productName: item.name,
        variantName:
          item.variantName || (item.portionType === "HALF" ? "Half" : null),
        productImage: item.imageUrl,
        quantity: item.quantity,
        price: item.priceSnapshot,
        total: (parseFloat(item.priceSnapshot) * item.quantity).toFixed(2),
        customizations: item.customizationNames || item.customizations || null,
      };
    });

    await OrderItem.bulkCreate(orderItemsToCreate, { transaction: t });

    // Deduct stock + auto-disable if out of stock
    for (const item of itemsToProcess) {
      if (item.itemType === "variant" || item.itemType === "product") {
        const modelClass =
          item.itemType === "variant" ? ProductVariant : Product;
        const refId =
          item.itemType === "variant" ? item.variantId : item.productId;
        const currentStock = parseFloat(item.dbItem.stock);
        const newStock = Math.max(0, currentStock - parseFloat(item.quantity));

        await modelClass.update(
          {
            stock: newStock,
            isAvailable: newStock > 0,
          },
          { where: { id: refId }, transaction: t },
        );
      } else if (item.itemType === "dish") {
        if (item.dbItem.availableQuantity !== null) {
          const newStock = Math.max(
            0,
            item.dbItem.availableQuantity - item.quantity,
          );
          await Dish.update(
            {
              availableQuantity: newStock,
              isAvailable: newStock > 0,
            },
            { where: { id: item.dishId }, transaction: t },
          );
        }
      }
    }

    // Clear cart if we used the DB cart
    if (!bodyOrderItems || bodyOrderItems.length === 0) {
      const cart = await Cart.findOne({ where: { userId: req.user.id } });
      if (cart) {
        await CartItem.destroy({ where: { cartId: cart.id }, transaction: t });
        await cart.update(
          { storeId: null, restaurantId: null },
          { transaction: t },
        );
      }
    }

    await t.commit();

    try {
      // ── Passive behavior tracking ────────────────────────────────────────────────────────
      // Fire one PURCHASE event per item (fire-and-forget, outside the transaction)
      for (const item of itemsToProcess) {
        trackEvent(
          req.user.id,
          EVENTS.PURCHASE,
          {
            productId: String(item.productId || item.dishId),
            category: item.dbItem?.category?.name || null,
            price: parseFloat(item.priceSnapshot),
            quantity: item.quantity,
            orderId: order.id,
          },
          req,
        );
      }

      const fullOrder = await Order.findByPk(order.id, {
        include: [
          { model: OrderItem, as: "items" },
          { model: Store, as: "store", attributes: ["id", "name", "phone"] },
          { model: Address, as: "deliveryAddress" },
        ],
      });

      return res.status(201).json({
        success: true,
        message: "Order placed successfully!",
        order: fullOrder,
      });
    } catch (postCommitErr) {
      console.error("[placeOrder] Post-commit error:", postCommitErr);
      // Order is already committed, so we just return success but log the side-effect failure
      return res.status(201).json({
        success: true,
        message: "Order placed successfully!",
        orderId: order.id,
      });
    }
  } catch (err) {
    await t.rollback();
    console.error("[placeOrder]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to place order.",
      error: err.message,
    });
  }
};

// ─── Accept Order (Owner) ─────────────────────────────────────────────────────
/**
 * POST /api/orders/:id/accept
 * Owner confirms/accepts a PENDING order.
 * Sets status → CONFIRMED, records acceptedAt, and refreshes the SLA deadline.
 */
export const acceptOrder = async (req, res) => {
  try {
    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const order = await Order.findOne({
      where: { id: req.params.id, storeId: store.id },
    });
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });

    if (order.status !== "PENDING") {
      return res.status(400).json({
        success: false,
        message: `Cannot accept an order with status "${order.status}". Only PENDING orders can be accepted.`,
      });
    }

    // Refresh SLA: owner now has SLA_MINUTES to pack from the moment of acceptance
    const slaDeadline = new Date(Date.now() + SLA_MINUTES * 60 * 1000);

    await order.update({
      status: "CONFIRMED",
      acceptedAt: new Date(),
      slaDeadline,
    });

    return res.status(200).json({
      success: true,
      message: "Order accepted.",
      slaDeadline,
      slaMinutes: SLA_MINUTES,
      order,
    });
  } catch (err) {
    console.error("[acceptOrder]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to accept order.",
      error: err.message,
    });
  }
};

// ─── Reject Order (Owner) ─────────────────────────────────────────────────────
/**
 * POST /api/orders/:id/reject
 * Owner rejects a PENDING order (with a reason). Restores stock automatically.
 * Body: { rejectionReason: string }
 */
export const rejectOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    if (!store) {
      await t.rollback();
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });
    }

    const order = await Order.findOne({
      where: { id: req.params.id, storeId: store.id },
      include: [{ model: OrderItem, as: "items" }],
    });
    if (!order) {
      await t.rollback();
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });
    }

    if (!["PENDING", "CONFIRMED"].includes(order.status)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: `Cannot reject an order with status "${order.status}".`,
      });
    }

    const { rejectionReason } = req.body;
    if (!rejectionReason || !rejectionReason.trim()) {
      await t.rollback();
      return res
        .status(400)
        .json({ success: false, message: "A rejection reason is required." });
    }

    // Restore stock for each item
    for (const item of order.items) {
      const isVar = !!item.variantId;
      const modelClass = isVar ? ProductVariant : Product;
      const refId = isVar ? item.variantId : item.productId;

      if (refId) {
        const productOrVariant = await modelClass.findByPk(refId, {
          transaction: t,
        });
        if (productOrVariant) {
          const restoredStock =
            parseFloat(productOrVariant.stock) + parseFloat(item.quantity);
          await productOrVariant.update(
            { stock: restoredStock, isAvailable: true },
            { transaction: t },
          );
        }
      }
    }

    await order.update(
      {
        status: "REJECTED",
        rejectedAt: new Date(),
        rejectionReason: rejectionReason.trim(),
      },
      { transaction: t },
    );

    // Refund points if any
    if (order.pointsRedeemed > 0) {
      const user = await User.findByPk(order.userId, { transaction: t });
      if (user) {
        await user.update(
          { loyaltyPoints: user.loyaltyPoints + order.pointsRedeemed },
          { transaction: t },
        );
      }
    }

    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Order rejected and stock restored.",
      order,
    });
  } catch (err) {
    await t.rollback();
    console.error("[rejectOrder]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to reject order.",
      error: err.message,
    });
  }
};

// ─── Update Order Status (Owner) ──────────────────────────────────────────────
/**
 * PATCH /api/orders/:id/status
 * Enforces allowed status transitions:
 *   CONFIRMED → PACKED → OUT_FOR_DELIVERY → DELIVERED
 * Also allows: any → CANCELLED (by owner)
 */
const ALLOWED_TRANSITIONS = {
  CONFIRMED: ["PACKED", "READY", "CANCELLED"],
  PACKED: ["READY", "OUT_FOR_DELIVERY", "CANCELLED"],
  READY: ["OUT_FOR_DELIVERY", "CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "CANCELLED"],
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { status, cancelReason } = req.body;

    if (!status) {
      return res
        .status(400)
        .json({ success: false, message: "`status` is required." });
    }

    const newStatus = status.toUpperCase();

    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const order = await Order.findOne({
      where: { id: req.params.id, storeId: store.id },
    });
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });

    // Enforce transition rules
    const allowed = ALLOWED_TRANSITIONS[order.status];
    if (!allowed || !allowed.includes(newStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot move order from "${order.status}" to "${newStatus}". Allowed next statuses: ${allowed ? allowed.join(", ") : "none"}.`,
      });
    }

    const updates = { status: newStatus };
    if (newStatus === "PACKED") updates.packedAt = new Date();
    if (newStatus === "READY") updates.readyAt = new Date();
    if (newStatus === "DELIVERED") updates.deliveredAt = new Date();
    if (newStatus === "CANCELLED") {
      updates.cancelledAt = new Date();
      updates.cancelReason = cancelReason || "Cancelled by store";
    }

    // SLA breach check on PACKED
    let slaBreach = false;
    if (
      newStatus === "PACKED" &&
      order.slaDeadline &&
      new Date() > new Date(order.slaDeadline)
    ) {
      slaBreach = true;
    }

    await order.update(updates);

    // Points awarding/refunding
    if (newStatus === "DELIVERED" && order.earnedPoints > 0) {
      const user = await User.findByPk(order.userId);
      if (user) {
        await user.update({
          loyaltyPoints: user.loyaltyPoints + order.earnedPoints,
        });
      }
    } else if (newStatus === "CANCELLED" && order.pointsRedeemed > 0) {
      const user = await User.findByPk(order.userId);
      if (user) {
        await user.update({
          loyaltyPoints: user.loyaltyPoints + order.pointsRedeemed,
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${newStatus}.`,
      slaBreach: slaBreach
        ? "⚠️ This order was packed AFTER the SLA deadline."
        : null,
      order,
    });
  } catch (err) {
    console.error("[updateOrderStatus]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── SLA Breached Orders (Owner) ─────────────────────────────────────────────
/**
 * GET /api/orders/store/sla-breached
 * Returns active orders (PENDING or CONFIRMED) whose slaDeadline has passed.
 * These are orders at risk of not being packed in time.
 */
export const getSlaBreachedOrders = async (req, res) => {
  try {
    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const now = new Date();

    const orders = await Order.findAll({
      where: {
        storeId: store.id,
        status: ["PENDING", "CONFIRMED"],
        slaDeadline: { [Op.lt]: now },
      },
      include: [
        { model: OrderItem, as: "items" },
        {
          model: User,
          as: "customer",
          attributes: ["id", "name", "phone", "email"],
        },
        { model: Address, as: "deliveryAddress" },
      ],
      order: [["slaDeadline", "ASC"]],
    });

    return res.status(200).json({
      success: true,
      total: orders.length,
      message:
        orders.length > 0
          ? `⚠️ ${orders.length} order(s) have breached SLA.`
          : "✅ No SLA breaches.",
      orders,
    });
  } catch (err) {
    console.error("[getSlaBreachedOrders]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch SLA breached orders.",
      error: err.message,
    });
  }
};

// ─── Get My Orders (Customer) ─────────────────────────────────────────────────
export const getMyOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { customerId: req.user.id };
    if (status) where.status = status.toUpperCase();

    const { rows: orders, count } = await Order.findAndCountAll({
      where,
      include: [
        {
          model: OrderItem,
          as: "orderItems",
          include: [
            { model: Dish, as: "dish" },
            { model: Product, as: "product" },
          ],
        },
        {
          model: Store,
          as: "store",
          attributes: ["id", "name", "logo", "phone"],
        },
        {
          model: Restaurant,
          as: "restaurant",
          attributes: ["id", "name", "coverImageUrl", "phoneNumber"],
        },
        { model: Address, as: "deliveryAddress" },
      ],
      limit: parseInt(limit),
      offset,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / parseInt(limit)),
      orders,
    });
  } catch (err) {
    console.error("[getMyOrders]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders.",
      error: err.message,
    });
  }
};

// ─── Get Active Orders (Customer) ──────────────────────────────────────────────
/**
 * GET /api/orders/active
 * Returns orders that are in progress (not DELIVERED, CANCELLED, or REJECTED).
 */
export const getActiveOrders = async (req, res) => {
  try {
    const orders = await Order.findAll({
      where: {
        customerId: req.user.id,
        status: {
          [Op.notIn]: ["DELIVERED", "CANCELLED", "REJECTED"],
        },
      },
      include: [
        {
          model: OrderItem,
          as: "orderItems",
          include: [
            { model: Dish, as: "dish" },
            { model: Product, as: "product" },
          ],
        },
        {
          model: Store,
          as: "store",
          attributes: ["id", "name", "logo", "phone"],
        },
        {
          model: Restaurant,
          as: "restaurant",
          attributes: ["id", "name", "coverImageUrl", "phoneNumber"],
        },
        { model: Address, as: "deliveryAddress" },
      ],
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({ success: true, orders });
  } catch (err) {
    console.error("[getActiveOrders]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch active orders.",
      error: err.message,
    });
  }
};

// ─── Get Order By ID (Customer or Owner) ─────────────────────────────────────
export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [
        { model: OrderItem, as: "items" },
        {
          model: Store,
          as: "store",
          attributes: ["id", "name", "logo", "phone"],
        },
        { model: Address, as: "deliveryAddress" },
        {
          model: User,
          as: "customer",
          attributes: ["id", "name", "phone", "email"],
        },
      ],
    });

    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });

    const isCustomer = order.customerId === req.user.id;
    const store = await Store.findOne({
      where: { id: order.storeId, ownerId: req.user.id },
    });
    const isOwner = !!store;

    if (!isCustomer && !isOwner && req.user.role !== "ADMIN") {
      return res
        .status(403)
        .json({ success: false, message: "Access denied." });
    }

    // Attach SLA status for owner
    const slaInfo =
      isOwner || req.user.role === "ADMIN"
        ? {
            slaDeadline: order.slaDeadline,
            slaBreached:
              order.slaDeadline &&
              new Date() > new Date(order.slaDeadline) &&
              ![
                "PACKED",
                "OUT_FOR_DELIVERY",
                "DELIVERED",
                "CANCELLED",
                "REJECTED",
              ].includes(order.status),
          }
        : undefined;

    return res.status(200).json({ success: true, order, slaInfo });
  } catch (err) {
    console.error("[getOrderById]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Cancel Order (Customer) ──────────────────────────────────────────────────
export const cancelOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const order = await Order.findOne({
      where: { id: req.params.id, customerId: req.user.id },
      include: [{ model: OrderItem, as: "items" }],
    });

    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });
    if (!["PENDING", "CONFIRMED"].includes(order.status)) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an order with status "${order.status}".`,
      });
    }

    // Restore stock
    for (const item of order.items) {
      const isVar = !!item.variantId;
      const modelClass = isVar ? ProductVariant : Product;
      const refId = isVar ? item.variantId : item.productId;

      if (refId) {
        const productOrVariant = await modelClass.findByPk(refId, {
          transaction: t,
        });
        if (productOrVariant) {
          const restoredStock =
            parseFloat(productOrVariant.stock) + parseFloat(item.quantity);
          await productOrVariant.update(
            { stock: restoredStock, isAvailable: true },
            { transaction: t },
          );
        }
      }
    }

    await order.update(
      {
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancelReason: req.body.cancelReason || "Cancelled by customer",
      },
      { transaction: t },
    );

    await t.commit();
    return res
      .status(200)
      .json({ success: true, message: "Order cancelled.", order });
  } catch (err) {
    await t.rollback();
    console.error("[cancelOrder]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Get Store Orders (Owner) ─────────────────────────────────────────────────
export const getStoreOrders = async (req, res) => {
  try {
    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const { page = 1, limit = 20, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { storeId: store.id };
    if (status) where.status = status.toUpperCase();

    const { rows: orders, count } = await Order.findAndCountAll({
      where,
      include: [
        { model: OrderItem, as: "items" },
        {
          model: User,
          as: "customer",
          attributes: ["id", "name", "phone", "email"],
        },
        { model: Address, as: "deliveryAddress" },
      ],
      limit: parseInt(limit),
      offset,
      order: [["createdAt", "DESC"]],
    });

    // Annotate each order with SLA status
    const now = new Date();
    const annotated = orders.map((o) => {
      const plain = o.toJSON();
      plain.slaBreached =
        plain.slaDeadline &&
        now > new Date(plain.slaDeadline) &&
        ![
          "PACKED",
          "OUT_FOR_DELIVERY",
          "DELIVERED",
          "CANCELLED",
          "REJECTED",
        ].includes(plain.status);
      return plain;
    });

    return res.status(200).json({
      success: true,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / parseInt(limit)),
      orders: annotated,
    });
  } catch (err) {
    console.error("[getStoreOrders]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Restaurant Specific Orders (Owner Dashboard) ──────────────────────────────
/**
 * POST /api/orders/restaurant-orders
 * Body: { restaurantId }
 */
export const getRestaurantOrders = async (req, res) => {
  try {
    const { restaurantId } = req.body;
    if (!restaurantId)
      return res
        .status(400)
        .json({ success: false, message: "restaurantId is required." });

    if (req.user.role === "STAFF" && !req.staffPermissions?.viewOrders) {
      return res.status(403).json({
        success: false,
        message: "Access denied: You do not have permission to view orders.",
      });
    }

    const orders = await Order.findAll({
      where: {
        restaurantId,
        // Never show SCHEDULED orders to the restaurant — they appear only when promoted to PENDING
        status: { [Op.notIn]: ["SCHEDULED"] },
      },
      include: [
        { model: OrderItem, as: "orderItems" },
        { model: User, as: "user", attributes: ["id", "name", "phone"] },
        { model: Address, as: "deliveryAddress" },
      ],
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json(orders);
  } catch (err) {
    console.error("[getRestaurantOrders]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch restaurant orders.",
      error: err.message,
    });
  }
};

/**
 * POST /api/orders/update-status
 * Body: { id, status }
 */
export const updateRestaurantOrderStatus = async (req, res) => {
  try {
    const { id, status } = req.body;
    if (!id || !status)
      return res
        .status(400)
        .json({ success: false, message: "id and status are required." });

    if (req.user.role === "STAFF" && !req.staffPermissions?.manageOrders) {
      return res.status(403).json({
        success: false,
        message: "Access denied: You do not have permission to manage orders.",
      });
    }

    const order = await Order.findByPk(id, {
      include: [{ model: OrderItem, as: "orderItems" }],
    });
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });

    const newStatus = status.toUpperCase();
    const updates = { status: newStatus };
    if (newStatus === "ACCEPTED") updates.acceptedAt = new Date();
    if (newStatus === "READY") updates.readyAt = new Date();
    if (newStatus === "DELIVERED") updates.deliveredAt = new Date();

    if (newStatus === "CANCELLED") {
      updates.cancelledAt = new Date();
      updates.cancelReason = req.body.reason || "Cancelled by restaurant";

      // Restore stock
      for (const item of order.orderItems || []) {
        if (item.dishId) {
          const dish = await Dish.findByPk(item.dishId);
          if (dish && dish.availableQuantity !== null) {
            await dish.update({
              availableQuantity:
                parseFloat(dish.availableQuantity) + parseFloat(item.quantity),
              isAvailable: true,
            });
          }
        } else if (item.productId) {
          const isVar = !!item.variantId;
          const modelClass = isVar ? ProductVariant : Product;
          const refId = isVar ? item.variantId : item.productId;
          const productOrVariant = await modelClass.findByPk(refId);
          if (productOrVariant) {
            await productOrVariant.update({
              stock:
                parseFloat(productOrVariant.stock) + parseFloat(item.quantity),
              isAvailable: true,
            });
          }
        }
      }
    }

    await order.update(updates);

    // Points awarding/refunding for Restaurant App
    if (newStatus === "DELIVERED" && order.earnedPoints > 0) {
      const user = await User.findByPk(order.userId);
      if (user) {
        await user.update({
          loyaltyPoints: user.loyaltyPoints + order.earnedPoints,
        });
      }
    } else if (newStatus === "CANCELLED" && order.pointsRedeemed > 0) {
      const user = await User.findByPk(order.userId);
      if (user) {
        await user.update({
          loyaltyPoints: user.loyaltyPoints + order.pointsRedeemed,
        });
      }
    }
    return res
      .status(200)
      .json({ success: true, message: "Order status updated.", order });
  } catch (err) {
    console.error("[updateRestaurantOrderStatus]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update order status.",
      error: err.message,
    });
  }
};

/**
 * POST /api/orders/details
 * Compatibility endpoint for the main app's OrderDetailsScreen.
 * Returns order data in the legacy snake_case format.
 */
export const getOrderDetails = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id)
      return res
        .status(400)
        .json({ success: false, message: "id is required." });

    const order = await Order.findByPk(id, {
      include: [
        {
          model: OrderItem,
          as: "items",
          include: [
            { model: Dish, as: "dish" },
            { model: Product, as: "product" },
          ],
        },
        { model: Restaurant, as: "restaurant" },
        { model: Store, as: "store" },
        { model: Address, as: "deliveryAddress" },
        { model: User, as: "customer", attributes: ["id", "name", "phone"] },
        { model: User, as: "driver", attributes: ["id", "name", "phone"] },
      ],
    });

    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });

    // Return the order directly (Sequelize properties are now camelCase)
    return res.status(200).json({
      success: true,
      order: {
        ...order.toJSON(),
        restaurant: order.restaurant || order.store,
        // Ensure items have necessary frontend fields
        orderItems: (order.items || []).map((item) => ({
          ...item.toJSON(),
          dish: item.dish
            ? {
                name: item.dish.name,
                isVeg: item.dish.isVeg,
                imageUrl: item.dish.imageUrl,
              }
            : {
                name: item.product?.name || item.productName,
                isVeg: true,
                imageUrl: item.productImage,
              },
        })),
      },
    });
  } catch (err) {
    console.error("[getOrderDetails]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch order details.",
      error: err.message,
    });
  }
};
