import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  orderNumber: {
    type: DataTypes.STRING,
    unique: true,
  },
  customerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Users', key: 'id' },
    onDelete: 'RESTRICT',
  },
  storeId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Stores', key: 'id' },
    onDelete: 'RESTRICT',
  },
  addressId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'Addresses', key: 'id' },
    onDelete: 'SET NULL',
  },
  status: {
    type: DataTypes.ENUM(
      'PENDING',
      'CONFIRMED',
      'PACKED',
      'READY',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'CANCELLED',
      'REJECTED'
    ),
    defaultValue: 'PENDING',
  },
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  deliveryFee: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  discount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  totalAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  gst: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  handlingFee: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  marginalCharges: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  commission: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  otherCharges: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  paymentMethod: {
    type: DataTypes.ENUM('COD', 'ONLINE', 'WALLET'),
    defaultValue: 'COD',
  },
  paymentStatus: {
    type: DataTypes.ENUM('PENDING', 'PAID', 'FAILED', 'REFUNDED'),
    defaultValue: 'PENDING',
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  deliveredAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  cancelledAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  cancelReason: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  acceptedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  packedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  rejectedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  rejectionReason: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  readyAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  slaDeadline: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Owner must pack the order before this timestamp',
  },

  // ── Scheduling ───────────────────────────────────────────────────────────────
  scheduledDate: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    comment: 'Customer preferred delivery date (ASAP if null)',
  },
  scheduledSlotId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'DeliverySlots', key: 'id' },
    onDelete: 'SET NULL',
    comment: 'Specific delivery time slot chosen by customer',
  },

  // ── Delivery drop type ───────────────────────────────────────────────────────
  deliveryDropType: {
    type: DataTypes.ENUM(
      'HOME_DOOR',          // Standard home delivery to door
      'LEAVE_AT_GATE',      // Leave at main gate / entrance
      'LEAVE_WITH_SECURITY',// Hand to security / watchman
      'PICKUP_POINT'        // Customer collects from pickup point
    ),
    defaultValue: 'HOME_DOOR',
  },
  pickupPointId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'PickupPoints', key: 'id' },
    onDelete: 'SET NULL',
    comment: 'Required when deliveryDropType = PICKUP_POINT',
  },
  deliveryInstructions: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Extra instructions for the delivery person (e.g. flat no, landmark)',
  },
}, {
  timestamps: true,
  hooks: {
    beforeCreate: (order) => {
      // Generate a short readable order number
      order.orderNumber = 'ORD-' + Date.now().toString(36).toUpperCase();
    },
  },
});

export default Order;
