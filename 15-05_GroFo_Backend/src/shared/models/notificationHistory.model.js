import { DataTypes } from 'sequelize';
import { sequelize } from '../../config/database.js';

const NotificationHistory = sequelize.define('NotificationHistory', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
    onDelete: 'CASCADE',
  },
  type: {
    type: DataTypes.ENUM(
      // Customer events
      'ORDER_PLACED',
      'ORDER_CONFIRMED',
      'ORDER_PACKED',
      'ORDER_READY',
      'ORDER_OUT_FOR_DELIVERY',
      'ORDER_DELIVERED',
      'ORDER_CANCELLED',
      'ORDER_REJECTED',
      'OFFER',
      'PRICE_CHANGE',
      'ITEM_AVAILABLE',
      // Owner events
      'NEW_ORDER',
      'LOW_STOCK',
      'OUT_OF_STOCK',
      'PAYMENT_RECEIVED',
      'DAILY_SUMMARY'
    ),
    allowNull: false,
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  body: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  data: {
    type: DataTypes.JSONB,
    defaultValue: {},
    comment: 'Extra payload for deep-linking (orderId, productId, etc.)',
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  sentAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  timestamps: true,
  indexes: [
    { fields: ['userId', 'isRead'] },
    { fields: ['userId', 'sentAt'] },
  ],
});

export default NotificationHistory;
