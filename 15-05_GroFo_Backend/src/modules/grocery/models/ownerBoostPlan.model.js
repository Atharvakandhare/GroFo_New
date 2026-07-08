import { DataTypes } from 'sequelize';
import { sequelize } from '../../../config/database.js';

/**
 * OwnerBoostPlan — Subscription record for a shop owner's promotional plan.
 * Supports both Grocery stores and Restaurant owners.
 * Plans: FREE (default) | SILVER | GOLD
 *
 * On plan activation:
 *  - Store/Restaurant.boostScore is updated (controls listing rank)
 *  - Store/Restaurant.isFeatured flag is set
 *  - Featured badge type is set (SILVER → 'FEATURED', GOLD → 'TOP_PICK')
 *
 * On plan expiry (checked by daily cron):
 *  - boostScore reset to 0, isFeatured = false
 */
const OwnerBoostPlan = sequelize.define('OwnerBoostPlan', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  ownerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
    onDelete: 'CASCADE',
  },

  // ── Which entity is being boosted ────────────────────────────────────────────
  storeId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'stores', key: 'id' },
    onDelete: 'SET NULL',
    comment: 'Set when boosting a grocery store',
  },
  restaurantId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'restaurants', key: 'id' },
    onDelete: 'SET NULL',
    comment: 'Set when boosting a restaurant',
  },

  // ── Plan Details ─────────────────────────────────────────────────────────────
  plan: {
    type: DataTypes.ENUM('FREE', 'SILVER', 'GOLD'),
    defaultValue: 'FREE',
    allowNull: false,
  },
  startDate: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  endDate: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'null = no expiry (for FREE plan or lifetime deals)',
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  autoRenew: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Auto-renew on endDate',
  },

  // ── Payment Details ──────────────────────────────────────────────────────────
  paidAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: 'Amount paid for this plan (₹). 0 for FREE.',
  },
  billingCycle: {
    type: DataTypes.ENUM('MONTHLY', 'QUARTERLY', 'YEARLY', 'ONE_TIME'),
    defaultValue: 'MONTHLY',
  },
  transactionRef: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Payment gateway reference/transaction ID',
  },

  // ── Credits Model (alternative to subscription) ───────────────────────────────
  creditsUsed: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Owner loyalty credits spent to boost (alternative to cash payment)',
  },

  // ── Boost Settings ────────────────────────────────────────────────────────────
  maxBoostedProducts: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'How many products owner can mark as bonus-point products. FREE=0, SILVER=5, GOLD=20',
  },

  // ── Analytics Counters ────────────────────────────────────────────────────────
  impressions: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Times this store/restaurant appeared in featured position',
  },
  clicksFromFeatured: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Clicks received while in featured slot',
  },
  ordersFromFeatured: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Orders placed while store was in featured state',
  },
}, {
  tableName: 'owner_boost_plans',
  timestamps: true,
  indexes: [
    { fields: ['ownerId'] },
    { fields: ['storeId'] },
    { fields: ['restaurantId'] },
    { fields: ['isActive'] },
    { fields: ['endDate'] },
  ],
});

export default OwnerBoostPlan;
