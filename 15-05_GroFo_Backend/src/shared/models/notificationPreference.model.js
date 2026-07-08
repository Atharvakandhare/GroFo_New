import { DataTypes } from 'sequelize';
import { sequelize } from '../../config/database.js';

const NotificationPreference = sequelize.define('NotificationPreference', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    unique: true,
    references: { model: 'users', key: 'id' },
    onDelete: 'CASCADE',
  },

  // ── Customer preferences ──────────────────────────────────────────────────
  orderUpdates: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Order placed, packed, out for delivery, delivered',
  },
  offersDiscounts: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Promotional offers and discount notifications',
  },
  priceChanges: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Price drop/change alerts for products',
  },
  itemAvailability: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Back-in-stock alerts for items',
  },

  // ── Owner / Shop preferences ───────────────────────────────────────────────
  newOrders: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Alert when a new order is placed at the store',
  },
  stockAlerts: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Low-stock or out-of-stock alerts',
  },
  paymentAlerts: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Payment received / refunded alerts',
  },
  dailySummary: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Daily order summary at 9 AM IST for owners',
  },
}, {
  timestamps: true,
});

export default NotificationPreference;
