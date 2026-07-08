import { DataTypes } from 'sequelize';
import { sequelize } from '../../config/database.js';

/**
 * LoyaltyConfig — Single-row admin config table.
 * All loyalty rates and tier thresholds are stored here.
 * Admin can update values at any time via /api/loyalty/admin/config.
 *
 * Default seed values:
 *   earnRate        = 1     → ₹1 spent = 1 point earned
 *   pointsPerRupee  = 10    → 10 points = ₹1 discount
 *   maxRedeemPct    = 20    → Max 20% of order value payable via points
 *   expiryDays      = 180   → Points expire after 180 days of inactivity (0 = never)
 *   referralBonus   = 100   → Points awarded to referrer on first referred order
 *
 * Tier thresholds (lifetime points ever earned, never decremented):
 *   silverThreshold  = 500
 *   goldThreshold    = 2000
 *   platinumThreshold= 10000
 *
 * Tier earn multipliers:
 *   bronzeMultiplier   = 1.0
 *   silverMultiplier   = 1.25
 *   goldMultiplier     = 1.5
 *   platinumMultiplier = 2.0
 */
const LoyaltyConfig = sequelize.define('LoyaltyConfig', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    defaultValue: 1,         // Only one config row, always id=1
    comment: 'Always 1 — singleton row',
  },

  // ── Earn & Redeem Rates ──────────────────────────────────────────────────────
  earnRate: {
    type: DataTypes.FLOAT,
    defaultValue: 1.0,
    allowNull: false,
    comment: 'Points earned per ₹1 spent. Default: 1 point per ₹1.',
  },
  pointsPerRupee: {
    type: DataTypes.FLOAT,
    defaultValue: 10.0,
    allowNull: false,
    comment: 'Points needed to get ₹1 discount. Default: 10 pts = ₹1.',
  },
  maxRedeemPct: {
    type: DataTypes.FLOAT,
    defaultValue: 20.0,
    allowNull: false,
    comment: 'Max % of order total that can be paid using points. Default: 20%.',
  },

  // ── Expiry ───────────────────────────────────────────────────────────────────
  expiryDays: {
    type: DataTypes.INTEGER,
    defaultValue: 180,
    allowNull: false,
    comment: 'Points expire after N days of inactivity. 0 = never expire.',
  },

  // ── Referral ─────────────────────────────────────────────────────────────────
  referralBonus: {
    type: DataTypes.INTEGER,
    defaultValue: 100,
    allowNull: false,
    comment: 'Points awarded to referrer when referred user completes first order.',
  },
  referredBonus: {
    type: DataTypes.INTEGER,
    defaultValue: 50,
    allowNull: false,
    comment: 'Points awarded to new user who signed up using a referral code.',
  },

  // ── Tier Thresholds (lifetime points) ────────────────────────────────────────
  silverThreshold: {
    type: DataTypes.INTEGER,
    defaultValue: 500,
    allowNull: false,
  },
  goldThreshold: {
    type: DataTypes.INTEGER,
    defaultValue: 2000,
    allowNull: false,
  },
  platinumThreshold: {
    type: DataTypes.INTEGER,
    defaultValue: 10000,
    allowNull: false,
  },

  // ── Tier Earn Multipliers ─────────────────────────────────────────────────────
  bronzeMultiplier: {
    type: DataTypes.FLOAT,
    defaultValue: 1.0,
    allowNull: false,
  },
  silverMultiplier: {
    type: DataTypes.FLOAT,
    defaultValue: 1.25,
    allowNull: false,
  },
  goldMultiplier: {
    type: DataTypes.FLOAT,
    defaultValue: 1.5,
    allowNull: false,
  },
  platinumMultiplier: {
    type: DataTypes.FLOAT,
    defaultValue: 2.0,
    allowNull: false,
  },
}, {
  tableName: 'loyalty_config',
  timestamps: true,
});

/**
 * getConfig() — always returns the singleton row, creates it with defaults if missing.
 */
LoyaltyConfig.getConfig = async () => {
  const [config] = await LoyaltyConfig.findOrCreate({
    where: { id: 1 },
    defaults: { id: 1 },
  });
  return config;
};

export default LoyaltyConfig;
