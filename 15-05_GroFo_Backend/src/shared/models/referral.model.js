import { DataTypes } from 'sequelize';
import { sequelize } from '../../config/database.js';

/**
 * Referral — Tracks referral relationships between users.
 * Each referral has a unique code generated at user signup.
 * Reward is granted when the referred user completes their FIRST order.
 */
const Referral = sequelize.define('Referral', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  referrerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
    onDelete: 'CASCADE',
    comment: 'User who shared the referral code',
  },
  referredId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
    onDelete: 'SET NULL',
    comment: 'New user who used the referral code (null until they sign up)',
  },
  referralCode: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    comment: 'Unique code e.g. REF-AB12XY shared by the referrer',
  },
  status: {
    type: DataTypes.ENUM(
      'PENDING',    // Referred user signed up but hasn't ordered yet
      'REWARDED',   // First order placed — both parties rewarded
      'EXPIRED'     // Code expired before use
    ),
    defaultValue: 'PENDING',
  },
  firstOrderId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'orders', key: 'id' },
    onDelete: 'SET NULL',
    comment: 'The first order placed by referred user that triggered the reward',
  },
  referrerPointsAwarded: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Points given to the referrer',
  },
  referredPointsAwarded: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Points given to the referred user (welcome bonus)',
  },
  rewardedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'When both parties were rewarded',
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'When the referral code expires (null = never)',
  },
}, {
  tableName: 'referrals',
  timestamps: true,
  indexes: [
    { fields: ['referrerId'] },
    { fields: ['referredId'] },
    { unique: true, fields: ['referralCode'] },
  ],
});

export default Referral;
