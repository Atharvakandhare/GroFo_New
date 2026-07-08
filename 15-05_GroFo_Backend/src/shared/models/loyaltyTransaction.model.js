import { DataTypes } from 'sequelize';
import { sequelize } from '../../config/database.js';

/**
 * LoyaltyTransaction — Ledger table for all point movements.
 * Every earn, redeem, bonus, expiry, or admin adjustment is recorded here.
 * The user's live balance is stored on User.loyaltyPoints (fast reads).
 * This table provides the full audit trail & history feed.
 */
const LoyaltyTransaction = sequelize.define('LoyaltyTransaction', {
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
  orderId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'orders', key: 'id' },
    onDelete: 'SET NULL',
    comment: 'Linked order (null for bonuses/referrals/admin adjustments)',
  },
  referralId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'referrals', key: 'id' },
    onDelete: 'SET NULL',
    comment: 'Linked referral record when type = REFERRAL',
  },

  // ── Transaction Type ─────────────────────────────────────────────────────────
  type: {
    type: DataTypes.ENUM(
      'EARN',           // Points earned from a purchase
      'REDEEM',         // Points spent for discount at checkout
      'BONUS',          // Owner-set bonus points on a product
      'REFERRAL',       // Points from referral program
      'EXPIRE',         // Points expired due to inactivity
      'REFUND',         // Points returned after order cancellation/rejection
      'ADMIN_ADJUST'    // Manual admin credit or debit
    ),
    allowNull: false,
  },

  // ── Amounts ──────────────────────────────────────────────────────────────────
  points: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'Positive = credit to wallet. Negative = debit from wallet.',
  },
  balanceBefore: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'User balance before this transaction.',
  },
  balanceAfter: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: 'User balance after this transaction.',
  },

  // ── Metadata ─────────────────────────────────────────────────────────────────
  description: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Human-readable reason, e.g. "Earned from Order ORD-XYZA"',
  },
  tierAtTime: {
    type: DataTypes.ENUM('BRONZE', 'SILVER', 'GOLD', 'PLATINUM'),
    allowNull: true,
    comment: 'User tier at the time of this transaction (for analytics)',
  },
  multiplierApplied: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: 'Tier multiplier that was applied when type=EARN',
  },

  // ── Expiry ───────────────────────────────────────────────────────────────────
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'When these specific points expire (null = never). Set at earn time based on LoyaltyConfig.expiryDays.',
  },
  isExpired: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'loyalty_transactions',
  timestamps: true,
  indexes: [
    { fields: ['userId'] },
    { fields: ['orderId'] },
    { fields: ['type'] },
    { fields: ['expiresAt'], where: { isExpired: false } },
  ],
});

export default LoyaltyTransaction;
