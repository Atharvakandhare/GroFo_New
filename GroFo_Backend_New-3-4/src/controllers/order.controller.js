import { Order, OrderItem, Cart, CartItem, Product, ProductVariant, Store, Address, User, DeliverySlot, PickupPoint } from '../models/index.model.js';
import { sequelize } from '../config/database.js';
import { calculateOrderBreakdown } from '../utils/orderCalculations.js';
import { Op } from 'sequelize';

// ─── SLA config ──────────────────────────────────────────────────────────────
// How many minutes the owner has to confirm + pack an order before SLA breach
const SLA_MINUTES = 30;

// ─── Place Order ──────────────────────────────────────────────────────────────
export const placeOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { 
      addressId, 
      paymentMethod = 'COD', 
      notes,
      scheduledDate,
      scheduledSlotId,
      deliveryDropType = 'HOME_DOOR',
      pickupPointId,
      deliveryInstructions,
    } = req.body;

    // Validate delivery drop type requirements
    if (deliveryDropType === 'PICKUP_POINT' && !pickupPointId) {
      return res.status(400).json({ success: false, message: 'pickupPointId is required when deliveryDropType is PICKUP_POINT.' });
    }

    if (scheduledSlotId) {
      const slot = await DeliverySlot.findByPk(scheduledSlotId);
      if (!slot || !slot.isActive) {
        return res.status(400).json({ success: false, message: 'Invalid or inactive delivery slot selected.' });
      }
      // Consider checking maxOrders capacity here if strict restriction is desired
    }

    // Load cart with items and product/variant details
    const cart = await Cart.findOne({
      where: { userId: req.user.id },
      include: [
        { 
          model: CartItem, 
          as: 'items', 
          include: [
            { model: Product, as: 'product' },
            { model: ProductVariant, as: 'variant' }
          ] 
        }
      ],
    });

    if (!cart || !cart.items || cart.items.length === 0) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Your cart is empty.' });
    }

    // Validate all items
    for (const item of cart.items) {
      const refItem = item.variant || item.product;
      const refName = refItem?.name || 'unknown';
      
      if (!refItem || !refItem.isAvailable) {
        await t.rollback();
        return res.status(400).json({ success: false, message: `Item "${refName}" is no longer available.` });
      }
      if (parseFloat(refItem.stock) < parseFloat(item.quantity)) {
        await t.rollback();
        return res.status(400).json({ success: false, message: `Insufficient stock for "${refName}". Only ${refItem.stock} left.` });
      }
    }

    // Validate address
    let address = null;
    if (addressId) {
      address = await Address.findOne({ where: { id: addressId, userId: req.user.id } });
      if (!address) {
        await t.rollback();
        return res.status(400).json({ success: false, message: 'Invalid delivery address.' });
      }
    }

    // Calculate totals
    const rawSubtotal = cart.items.reduce((sum, item) => sum + parseFloat(item.priceSnapshot) * item.quantity, 0);
    const breakdown = calculateOrderBreakdown(rawSubtotal);

    // SLA deadline starts from placement — owner has SLA_MINUTES to confirm + pack
    const slaDeadline = new Date(Date.now() + SLA_MINUTES * 60 * 1000);

    // Create order
    const order = await Order.create({
      customerId: req.user.id,
      storeId: cart.storeId,
      addressId: address?.id || null,
      paymentMethod,
      subtotal: breakdown.subtotal,
      deliveryFee: breakdown.deliveryFee,
      gst: breakdown.gst,
      handlingFee: breakdown.handlingFee,
      marginalCharges: breakdown.marginalCharges,
      commission: breakdown.commission,
      otherCharges: breakdown.otherCharges,
      totalAmount: breakdown.totalAmount,
      notes,
      slaDeadline,
      scheduledDate: scheduledDate || null,
      scheduledSlotId: scheduledSlotId || null,
      deliveryDropType,
      pickupPointId: pickupPointId || null,
      deliveryInstructions: deliveryInstructions || null,
    }, { transaction: t });

    // Create order items + deduct stock
    const orderItems = cart.items.map(item => {
      const refItem = item.variant || item.product;
      return {
        orderId: order.id,
        productId: item.productId,
        variantId: item.variantId,
        productName: item.product.name,
        variantName: item.variant?.name || null,
        productImage: refItem.images?.[0] || item.product.images?.[0] || null,
        quantity: item.quantity,
        price: item.priceSnapshot,
        total: (parseFloat(item.priceSnapshot) * item.quantity).toFixed(2),
      };
    });

    await OrderItem.bulkCreate(orderItems, { transaction: t });

    // Deduct stock + auto-disable if out of stock
    for (const item of cart.items) {
      const isVar = !!item.variant;
      const modelClass = isVar ? ProductVariant : Product;
      const refId = isVar ? item.variantId : item.productId;
      const currentStock = isVar ? parseFloat(item.variant.stock) : parseFloat(item.product.stock);
      const newStock = Math.max(0, currentStock - parseFloat(item.quantity));

      await modelClass.update(
        { 
          stock: newStock,
          isAvailable: newStock > 0 
        }, 
        { where: { id: refId }, transaction: t }
      );
    }

    // Clear cart
    await CartItem.destroy({ where: { cartId: cart.id }, transaction: t });
    await cart.update({ storeId: null }, { transaction: t });

    await t.commit();

    const fullOrder = await Order.findByPk(order.id, {
      include: [
        { model: OrderItem, as: 'items' },
        { model: Store, as: 'store', attributes: ['id', 'name', 'phone'] },
        { model: Address, as: 'deliveryAddress' },
      ],
    });

    return res.status(201).json({ success: true, message: 'Order placed successfully!', order: fullOrder });
  } catch (err) {
    await t.rollback();
    console.error('[placeOrder]', err);
    return res.status(500).json({ success: false, message: 'Failed to place order.', error: err.message });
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
    if (!store) return res.status(404).json({ success: false, message: 'Store not found.' });

    const order = await Order.findOne({ where: { id: req.params.id, storeId: store.id } });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    if (order.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: `Cannot accept an order with status "${order.status}". Only PENDING orders can be accepted.` });
    }

    // Refresh SLA: owner now has SLA_MINUTES to pack from the moment of acceptance
    const slaDeadline = new Date(Date.now() + SLA_MINUTES * 60 * 1000);

    await order.update({
      status: 'CONFIRMED',
      acceptedAt: new Date(),
      slaDeadline,
    });

    return res.status(200).json({
      success: true,
      message: 'Order accepted.',
      slaDeadline,
      slaMinutes: SLA_MINUTES,
      order,
    });
  } catch (err) {
    console.error('[acceptOrder]', err);
    return res.status(500).json({ success: false, message: 'Failed to accept order.', error: err.message });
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
      return res.status(404).json({ success: false, message: 'Store not found.' });
    }

    const order = await Order.findOne({
      where: { id: req.params.id, storeId: store.id },
      include: [{ model: OrderItem, as: 'items' }],
    });
    if (!order) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: `Cannot reject an order with status "${order.status}".` });
    }

    const { rejectionReason } = req.body;
    if (!rejectionReason || !rejectionReason.trim()) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'A rejection reason is required.' });
    }

    // Restore stock for each item
    for (const item of order.items) {
      const isVar = !!item.variantId;
      const modelClass = isVar ? ProductVariant : Product;
      const refId = isVar ? item.variantId : item.productId;

      if (refId) {
        const productOrVariant = await modelClass.findByPk(refId, { transaction: t });
        if (productOrVariant) {
          const restoredStock = parseFloat(productOrVariant.stock) + parseFloat(item.quantity);
          await productOrVariant.update(
            { stock: restoredStock, isAvailable: true },
            { transaction: t }
          );
        }
      }
    }

    await order.update({
      status: 'REJECTED',
      rejectedAt: new Date(),
      rejectionReason: rejectionReason.trim(),
    }, { transaction: t });

    await t.commit();

    return res.status(200).json({ success: true, message: 'Order rejected and stock restored.', order });
  } catch (err) {
    await t.rollback();
    console.error('[rejectOrder]', err);
    return res.status(500).json({ success: false, message: 'Failed to reject order.', error: err.message });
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
  CONFIRMED: ['PACKED', 'READY', 'CANCELLED'],
  PACKED: ['READY', 'OUT_FOR_DELIVERY', 'CANCELLED'],
  READY: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED'],
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { status, cancelReason } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, message: '`status` is required.' });
    }

    const newStatus = status.toUpperCase();

    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    if (!store) return res.status(404).json({ success: false, message: 'Store not found.' });

    const order = await Order.findOne({ where: { id: req.params.id, storeId: store.id } });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    // Enforce transition rules
    const allowed = ALLOWED_TRANSITIONS[order.status];
    if (!allowed || !allowed.includes(newStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot move order from "${order.status}" to "${newStatus}". Allowed next statuses: ${allowed ? allowed.join(', ') : 'none'}.`,
      });
    }

    const updates = { status: newStatus };
    if (newStatus === 'PACKED') updates.packedAt = new Date();
    if (newStatus === 'READY') updates.readyAt = new Date();
    if (newStatus === 'DELIVERED') updates.deliveredAt = new Date();
    if (newStatus === 'CANCELLED') {
      updates.cancelledAt = new Date();
      updates.cancelReason = cancelReason || 'Cancelled by store';
    }

    // SLA breach check on PACKED
    let slaBreach = false;
    if (newStatus === 'PACKED' && order.slaDeadline && new Date() > new Date(order.slaDeadline)) {
      slaBreach = true;
    }

    await order.update(updates);

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${newStatus}.`,
      slaBreach: slaBreach ? '⚠️ This order was packed AFTER the SLA deadline.' : null,
      order,
    });
  } catch (err) {
    console.error('[updateOrderStatus]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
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
    if (!store) return res.status(404).json({ success: false, message: 'Store not found.' });

    const now = new Date();

    const orders = await Order.findAll({
      where: {
        storeId: store.id,
        status: ['PENDING', 'CONFIRMED'],
        slaDeadline: { [Op.lt]: now },
      },
      include: [
        { model: OrderItem, as: 'items' },
        { model: User, as: 'customer', attributes: ['id', 'name', 'phone', 'email'] },
        { model: Address, as: 'deliveryAddress' },
      ],
      order: [['slaDeadline', 'ASC']],
    });

    return res.status(200).json({
      success: true,
      total: orders.length,
      message: orders.length > 0 ? `⚠️ ${orders.length} order(s) have breached SLA.` : '✅ No SLA breaches.',
      orders,
    });
  } catch (err) {
    console.error('[getSlaBreachedOrders]', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch SLA breached orders.', error: err.message });
  }
};

// ─── Get My Orders (Customer) ─────────────────────────────────────────────────
export const getMyOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { customerId: req.user.id };
    if (status) where.status = status.toUpperCase();

    // Filtering by type (Food vs Grocery) as per old backend logic
    const storeWhere = { isActive: true };
    if (req.query.type === 'food') {
      storeWhere.storeCategory = 'RESTAURANT';
    } else if (req.query.type === 'grocery') {
      storeWhere.storeCategory = { [Op.ne]: 'RESTAURANT' };
    }

    const { rows: orders, count } = await Order.findAndCountAll({
      where,
      include: [
        { model: OrderItem, as: 'items' },
        { 
          model: Store, 
          as: 'store', 
          attributes: ['id', 'name', 'logo', 'phone', 'storeCategory'],
          where: storeWhere
        },
        { model: Address, as: 'deliveryAddress' },
      ],
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'DESC']],
    });

    return res.status(200).json({ success: true, total: count, page: parseInt(page), totalPages: Math.ceil(count / parseInt(limit)), orders });
  } catch (err) {
    console.error('[getMyOrders]', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch orders.', error: err.message });
  }
};

// ─── Get Order By ID (Customer or Owner) ─────────────────────────────────────
export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [
        { model: OrderItem, as: 'items' },
        { model: Store, as: 'store', attributes: ['id', 'name', 'logo', 'phone'] },
        { model: Address, as: 'deliveryAddress' },
        { model: User, as: 'customer', attributes: ['id', 'name', 'phone', 'email'] },
      ],
    });

    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    const isCustomer = order.customerId === req.user.id;
    const store = await Store.findOne({ where: { id: order.storeId, ownerId: req.user.id } });
    const isOwner = !!store;

    if (!isCustomer && !isOwner && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    // Attach SLA status for owner
    const slaInfo = isOwner || req.user.role === 'ADMIN' ? {
      slaDeadline: order.slaDeadline,
      slaBreached: order.slaDeadline && new Date() > new Date(order.slaDeadline) && !['PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REJECTED'].includes(order.status),
    } : undefined;

    return res.status(200).json({ success: true, order, slaInfo });
  } catch (err) {
    console.error('[getOrderById]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};

// ─── Cancel Order (Customer) ──────────────────────────────────────────────────
export const cancelOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const order = await Order.findOne({
      where: { id: req.params.id, customerId: req.user.id },
      include: [{ model: OrderItem, as: 'items' }],
    });

    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      await t.rollback();
      return res.status(400).json({ success: false, message: `Cannot cancel an order with status "${order.status}".` });
    }

    // Restore stock
    for (const item of order.items) {
      const isVar = !!item.variantId;
      const modelClass = isVar ? ProductVariant : Product;
      const refId = isVar ? item.variantId : item.productId;

      if (refId) {
        const productOrVariant = await modelClass.findByPk(refId, { transaction: t });
        if (productOrVariant) {
          const restoredStock = parseFloat(productOrVariant.stock) + parseFloat(item.quantity);
          await productOrVariant.update(
            { stock: restoredStock, isAvailable: true },
            { transaction: t }
          );
        }
      }
    }

    await order.update({
      status: 'CANCELLED',
      cancelledAt: new Date(),
      cancelReason: req.body.cancelReason || 'Cancelled by customer',
    }, { transaction: t });

    await t.commit();
    return res.status(200).json({ success: true, message: 'Order cancelled.', order });
  } catch (err) {
    await t.rollback();
    console.error('[cancelOrder]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};

// ─── Get Store Orders (Owner) ─────────────────────────────────────────────────
export const getStoreOrders = async (req, res) => {
  try {
    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    if (!store) return res.status(404).json({ success: false, message: 'Store not found.' });

    const { page = 1, limit = 20, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { storeId: store.id };
    if (status) where.status = status.toUpperCase();

    const { rows: orders, count } = await Order.findAndCountAll({
      where,
      include: [
        { model: OrderItem, as: 'items' },
        { model: User, as: 'customer', attributes: ['id', 'name', 'phone', 'email'] },
        { model: Address, as: 'deliveryAddress' },
      ],
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'DESC']],
    });

    // Annotate each order with SLA status
    const now = new Date();
    const annotated = orders.map(o => {
      const plain = o.toJSON();
      plain.slaBreached = plain.slaDeadline && now > new Date(plain.slaDeadline) && !['PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REJECTED'].includes(plain.status);
      return plain;
    });

    return res.status(200).json({ success: true, total: count, page: parseInt(page), totalPages: Math.ceil(count / parseInt(limit)), orders: annotated });
  } catch (err) {
    console.error('[getStoreOrders]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};
