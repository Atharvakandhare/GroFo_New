import LoyaltyConfig from '../models/loyaltyConfig.model.js';
import LoyaltyTransaction from '../models/loyaltyTransaction.model.js';
import User from '../models/user.model.js';
import Order from '../models/order.model.js';
import Referral from '../models/referral.model.js';

/**
 * loyalty.service.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for all customer loyalty operations.
 * All point mutations go through this service so the ledger stays consistent.
 *
 * Public API:
 *   earnPoints(userId, orderId, orderAmount, bonusMultiplier?)
 *   redeemPoints(userId, pointsToRedeem, orderId?)  → { discountAmount }
 *   refundPoints(userId, pointsToRefund, orderId, description?)
 *   getWallet(userId)                               → wallet summary
 *   getHistory(userId, page, limit)                 → paginated ledger
 *   generateReferralCode(userId)                    → 'REF-XXXXXX'
 *   expireOldPoints()                               → run as cron
 *   getConfig()                                     → LoyaltyConfig singleton
 *   updateConfig(adminId, updates)                  → update singleton
 */

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Compute tier name from total lifetime points + config thresholds */
function computeTier(lifetimePoints, config) {
  if (lifetimePoints >= config.platinumThreshold) return 'PLATINUM';
  if (lifetimePoints >= config.goldThreshold) return 'GOLD';
  if (lifetimePoints >= config.silverThreshold) return 'SILVER';
  return 'BRONZE';
}

/** Get the earn multiplier for a given tier */
export function tierMultiplier(tier, config) {
  const map = {
    BRONZE: config.bronzeMultiplier,
    SILVER: config.silverMultiplier,
    GOLD: config.goldMultiplier,
    PLATINUM: config.platinumMultiplier,
  };
  return map[tier] ?? 1.0;
}

/** Write a ledger row and atomically update user balance */
async function writeLedger({ userId, type, points, orderId = null, referralId = null, description, config, transaction }) {
  const user = await User.findByPk(userId, { transaction });
  if (!user) throw new Error(`User ${userId} not found`);

  const balanceBefore = user.loyaltyPoints;
  const balanceAfter = Math.max(0, balanceBefore + points);

  // Recalculate tier (only ever goes up based on totalLifetimePoints)
  const newLifetime = type === 'EARN' || type === 'BONUS' || type === 'REFERRAL'
    ? user.totalLifetimePoints + Math.abs(points)
    : user.totalLifetimePoints;

  const newTier = computeTier(newLifetime, config);
  const multiplier = type === 'EARN' ? tierMultiplier(newTier, config) : null;

  // Expiry date for earned points
  let expiresAt = null;
  if (config.expiryDays > 0 && (type === 'EARN' || type === 'BONUS' || type === 'REFERRAL')) {
    expiresAt = new Date(Date.now() + config.expiryDays * 24 * 60 * 60 * 1000);
  }

  await user.update({
    loyaltyPoints: balanceAfter,
    totalLifetimePoints: newLifetime,
    loyaltyTier: newTier,
  }, { transaction });

  const txn = await LoyaltyTransaction.create({
    userId,
    orderId,
    referralId,
    type,
    points,
    balanceBefore,
    balanceAfter,
    description,
    tierAtTime: newTier,
    multiplierApplied: multiplier,
    expiresAt,
  }, { transaction });

  return { txn, balanceBefore, balanceAfter, tier: newTier, lifetimePoints: newLifetime };
}

// ── Public Methods ─────────────────────────────────────────────────────────────

/**
 * earnPoints — Award points after a delivered order.
 * @param {string}  userId
 * @param {string}  orderId
 * @param {number}  orderAmount    grandTotal in ₹
 * @param {number}  [bonusMultiplier=1.0]  Extra multiplier from product/owner boost
 * @param {object}  [transaction]  Optional Sequelize transaction
 */
export async function earnPoints(userId, orderId, orderAmount, bonusMultiplier = 1.0, transaction = null) {
  const config = await LoyaltyConfig.getConfig();
  const user = await User.findByPk(userId, { transaction });
  if (!user) return null;

  const baseMult = tierMultiplier(user.loyaltyTier, config);
  const totalMult = baseMult * bonusMultiplier;
  const rawPoints = Math.floor(parseFloat(orderAmount) * config.earnRate * totalMult);

  if (rawPoints <= 0) return null;

  return writeLedger({
    userId,
    type: 'EARN',
    points: rawPoints,
    orderId,
    description: `Earned ${rawPoints} pts on order (×${totalMult} multiplier)`,
    config,
    transaction,
  });
}

/**
 * awardEarnedPoints — Award a specific amount of points that was pre-calculated at order time.
 */
export async function awardEarnedPoints(userId, orderId, points, transaction = null) {
  if (!points || points <= 0) return null;
  const config = await LoyaltyConfig.getConfig();
  return writeLedger({
    userId,
    type: 'EARN',
    points,
    orderId,
    description: `Earned ${points} pts on order`,
    config,
    transaction,
  });
}

/**
 * redeemPoints — Deduct points at checkout, return discount amount in ₹.
 * Validates: sufficient balance, max redeem cap (% of order).
 * @returns {{ discountAmount: number, pointsUsed: number }}
 */
export async function redeemPoints(userId, pointsToRedeem, orderId = null, orderTotal = null, transaction = null) {
  if (!pointsToRedeem || pointsToRedeem <= 0) throw new Error('pointsToRedeem must be > 0');

  const config = await LoyaltyConfig.getConfig();
  const user = await User.findByPk(userId, { transaction });
  if (!user) throw new Error('User not found');

  if (user.loyaltyPoints < pointsToRedeem) {
    throw new Error(`Insufficient points. You have ${user.loyaltyPoints}, requested ${pointsToRedeem}.`);
  }

  // Cap redemption to maxRedeemPct% of order total
  if (orderTotal) {
    const maxDiscount = (parseFloat(orderTotal) * config.maxRedeemPct) / 100;
    const maxPoints = Math.floor(maxDiscount * config.pointsPerRupee);
    if (pointsToRedeem > maxPoints) {
      throw new Error(`Cannot redeem more than ${maxPoints} points on this order (${config.maxRedeemPct}% cap).`);
    }
  }

  const discountAmount = pointsToRedeem / config.pointsPerRupee;

  await writeLedger({
    userId,
    type: 'REDEEM',
    points: -pointsToRedeem,
    orderId,
    description: `Redeemed ${pointsToRedeem} pts for ₹${discountAmount.toFixed(2)} discount`,
    config,
    transaction,
  });

  return { discountAmount, pointsUsed: pointsToRedeem };
}

/**
 * refundPoints — Restore points when an order is cancelled or rejected.
 */
export async function refundPoints(userId, pointsToRefund, orderId = null, description = 'Points refunded on order cancellation', transaction = null) {
  if (!pointsToRefund || pointsToRefund <= 0) return null;
  const config = await LoyaltyConfig.getConfig();
  return writeLedger({ userId, type: 'REFUND', points: pointsToRefund, orderId, description, config, transaction });
}

/**
 * awardBonus — Award bonus points manually (e.g. referral, admin adjustment).
 */
export async function awardBonus(userId, points, type = 'BONUS', description = 'Bonus points awarded', referralId = null, transaction = null) {
  const config = await LoyaltyConfig.getConfig();
  return writeLedger({ userId, type, points, referralId, description, config, transaction });
}

/**
 * getWallet — Summary object for the wallet UI.
 */
export async function getWallet(userId) {
  const config = await LoyaltyConfig.getConfig();
  const user = await User.findByPk(userId, { attributes: ['id', 'name', 'loyaltyPoints', 'loyaltyTier', 'totalLifetimePoints', 'referralCode'] });
  if (!user) throw new Error('User not found');

  // Tier progress
  const thresholds = { BRONZE: 0, SILVER: config.silverThreshold, GOLD: config.goldThreshold, PLATINUM: config.platinumThreshold };
  const tiers = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'];
  const tierIdx = tiers.indexOf(user.loyaltyTier);
  const nextTier = tiers[tierIdx + 1] || null;
  const currentThreshold = thresholds[user.loyaltyTier];
  const nextThreshold = nextTier ? thresholds[nextTier] : null;
  const progressPct = nextThreshold
    ? Math.min(100, Math.round(((user.totalLifetimePoints - currentThreshold) / (nextThreshold - currentThreshold)) * 100))
    : 100;

  const pointsValue = user.loyaltyPoints / config.pointsPerRupee;

  return {
    balance: user.loyaltyPoints,
    balanceValue: `₹${pointsValue.toFixed(2)}`,
    tier: user.loyaltyTier,
    nextTier,
    tierProgress: progressPct,
    totalLifetimePoints: user.totalLifetimePoints,
    pointsPerRupee: config.pointsPerRupee,
    earnRate: config.earnRate,
    maxRedeemPct: config.maxRedeemPct,
    referralCode: user.referralCode,
    tierPerks: getTierPerks(user.loyaltyTier, config),
  };
}

/**
 * getHistory — Paginated transaction ledger.
 */
export async function getHistory(userId, page = 1, limit = 20) {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const { rows, count } = await LoyaltyTransaction.findAndCountAll({
    where: { userId },
    order: [['createdAt', 'DESC']],
    limit: parseInt(limit),
    offset,
  });
  return {
    transactions: rows,
    total: count,
    page: parseInt(page),
    totalPages: Math.ceil(count / parseInt(limit)),
  };
}

/**
 * handleReferralSignup — Called when a new user signs up with a referral code.
 * Creates the link and awards the welcome bonus to the new user.
 */
export async function handleReferralSignup(referredId, code, transaction = null) {
  if (!code) return null;

  const config = await LoyaltyConfig.getConfig();
  const referrer = await User.findOne({ where: { referralCode: code }, transaction });
  
  if (!referrer) return null; // Invalid code, just ignore
  if (referrer.id === referredId) return null; // Self-referral protection

  const referral = await Referral.create({
    referrerId: referrer.id,
    referredId: referredId,
    referralCode: code,
    status: 'PENDING',
    referredPointsAwarded: config.referredBonus,
  }, { transaction });

  // Award welcome bonus to the new user
  if (config.referredBonus > 0) {
    await awardBonus(referredId, config.referredBonus, 'REFERRAL', `Welcome bonus from referral code ${code}`, referral.id, transaction);
  }

  return referral;
}

/**
 * processReferralReward — Called when a user completes their first order.
 * Awards the referrer their bonus.
 */
export async function processReferralReward(userId, orderId, transaction = null) {
  const referral = await Referral.findOne({ 
    where: { referredId: userId, status: 'PENDING' },
    transaction 
  });

  if (!referral) return null;

  const config = await LoyaltyConfig.getConfig();
  
  // Update referral record
  await referral.update({
    status: 'REWARDED',
    firstOrderId: orderId,
    referrerPointsAwarded: config.referralBonus,
    rewardedAt: new Date(),
  }, { transaction });

  // Award points to referrer
  if (config.referralBonus > 0) {
    await awardBonus(referral.referrerId, config.referralBonus, 'REFERRAL', `Referral bonus for user ${userId}'s first order`, referral.id, transaction);
  }

  return referral;
}

/** generateReferralCode — Creates and saves a unique REF-XXXXXX code for user. */
export async function generateReferralCode(userId) {
  const user = await User.findByPk(userId);
  if (!user) throw new Error('User not found');
  if (user.referralCode) return user.referralCode;

  const code = 'REF-' + Math.random().toString(36).substring(2, 8).toUpperCase();
  await user.update({ referralCode: code });
  return code;
}

/** getConfig — expose config to admin controller */
export async function getConfig() {
  return LoyaltyConfig.getConfig();
}

/** updateConfig — admin only */
export async function updateConfig(updates) {
  const config = await LoyaltyConfig.getConfig();
  const allowed = [
    'earnRate', 'pointsPerRupee', 'maxRedeemPct', 'expiryDays',
    'referralBonus', 'referredBonus',
    'silverThreshold', 'goldThreshold', 'platinumThreshold',
    'bronzeMultiplier', 'silverMultiplier', 'goldMultiplier', 'platinumMultiplier',
  ];
  const filtered = Object.fromEntries(Object.entries(updates).filter(([k]) => allowed.includes(k)));
  await config.update(filtered);
  return config;
}

/**
 * expireOldPoints — Run as nightly cron.
 * Marks expired transactions and deducts those points from user balances.
 */
export async function expireOldPoints() {
  const { Op } = await import('sequelize');
  const config = await LoyaltyConfig.getConfig();
  if (config.expiryDays === 0) return { expired: 0 };

  const now = new Date();
  const expiredTxns = await LoyaltyTransaction.findAll({
    where: {
      isExpired: false,
      expiresAt: { [Op.lt]: now },
      type: { [Op.in]: ['EARN', 'BONUS', 'REFERRAL'] },
    },
  });

  let expiredCount = 0;
  for (const txn of expiredTxns) {
    await txn.update({ isExpired: true });
    await writeLedger({
      userId: txn.userId,
      type: 'EXPIRE',
      points: -Math.abs(txn.points),
      description: `Points from ${txn.createdAt.toDateString()} expired`,
      config,
      transaction: null,
    });
    expiredCount++;
  }

  return { expired: expiredCount };
}

// ── Utility ────────────────────────────────────────────────────────────────────

function getTierPerks(tier, config) {
  const perks = {
    BRONZE: { earnMultiplier: config.bronzeMultiplier, extras: [] },
    SILVER: { earnMultiplier: config.silverMultiplier, extras: ['Early access to deals', 'Featured products discount'] },
    GOLD: { earnMultiplier: config.goldMultiplier, extras: ['Free delivery on 1 order/month', 'Priority support', 'Early access to deals'] },
    PLATINUM: { earnMultiplier: config.platinumMultiplier, extras: ['Dedicated support', 'Exclusive offers', 'Free delivery always', 'Priority queue'] },
  };
  return perks[tier] || perks.BRONZE;
}
