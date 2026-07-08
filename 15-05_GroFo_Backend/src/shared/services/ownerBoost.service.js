import Store from '../../modules/grocery/models/store.model.js';
import OwnerBoostPlan from '../../modules/grocery/models/ownerBoostPlan.model.js';
import Restaurant from '../../modules/restaurants/models/restaurant.model.js';
import User from '../models/user.model.js';
import { Op } from 'sequelize';

/**
 * ownerBoost.service.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Manages shop-owner promotional plans that boost their listing position.
 *
 * Plan Benefits:
 *   FREE   → boostScore=0,  isFeatured=false, maxBoostedProducts=0
 *   SILVER → boostScore=50, isFeatured=true,  badge=FEATURED,  maxBoostedProducts=5
 *   GOLD   → boostScore=100,isFeatured=true,  badge=TOP_PICK,  maxBoostedProducts=20
 *
 * Supports BOTH payment models:
 *   1. Cash subscription (paidAmount + transactionRef)
 *   2. Loyalty credits deduction (creditsUsed from owner's loyaltyPoints)
 */

// ── Config ────────────────────────────────────────────────────────────────────

const PLAN_CONFIG = {
  FREE:   { boostScore: 0,   isFeatured: false, badge: 'NONE',     maxProducts: 0,  monthlyPrice: 0 },
  SILVER: { boostScore: 50,  isFeatured: true,  badge: 'FEATURED', maxProducts: 5,  monthlyPrice: 499 },
  GOLD:   { boostScore: 100, isFeatured: true,  badge: 'TOP_PICK', maxProducts: 20, monthlyPrice: 999 },
};

// ── Helpers ────────────────────────────────────────────────────────────────────

async function applyBoostToEntity(storeId, restaurantId, plan) {
  const cfg = PLAN_CONFIG[plan] || PLAN_CONFIG.FREE;

  if (storeId) {
    await Store.update({
      boostScore:       cfg.boostScore,
      isFeatured:       cfg.isFeatured,
      featuredBadgeType: cfg.badge,
    }, { where: { id: storeId } });
  }

  if (restaurantId) {
    await Restaurant.update({
      boostScore:       cfg.boostScore,
      isFeatured:       cfg.isFeatured,
      featuredBadgeType: cfg.badge,
    }, { where: { id: restaurantId } });
  }
}

async function resetBoost(storeId, restaurantId) {
  await applyBoostToEntity(storeId, restaurantId, 'FREE');
}

// ── Public Methods ─────────────────────────────────────────────────────────────

/**
 * getPlans — Return available plans and their pricing/features.
 */
export function getPlans() {
  return Object.entries(PLAN_CONFIG).map(([plan, cfg]) => ({
    plan,
    monthlyPrice: cfg.monthlyPrice,
    boostScore: cfg.boostScore,
    isFeatured: cfg.isFeatured,
    badgeType: cfg.badge,
    maxBoostedProducts: cfg.maxProducts,
    features: getPlanFeatures(plan),
  }));
}

/**
 * activatePlan — Subscribe an owner to a boost plan.
 *
 * @param {object} opts
 * @param {string} opts.ownerId
 * @param {'SILVER'|'GOLD'} opts.plan
 * @param {string} [opts.storeId]
 * @param {string} [opts.restaurantId]
 * @param {number} [opts.months=1]            Duration in months
 * @param {string} [opts.paymentMethod='CASH'] 'CASH' | 'CREDITS'
 * @param {string} [opts.transactionRef]       Payment gateway ref (for CASH)
 * @param {number} [opts.creditsUsed=0]        Loyalty points spent (for CREDITS)
 */
export async function activatePlan({ ownerId, plan, storeId, restaurantId, months = 1, paymentMethod = 'CASH', transactionRef = null, creditsUsed = 0 }) {
  if (!PLAN_CONFIG[plan]) throw new Error(`Invalid plan: ${plan}. Must be FREE, SILVER, or GOLD.`);
  if (!storeId && !restaurantId) throw new Error('Either storeId or restaurantId is required.');

  const cfg = PLAN_CONFIG[plan];

  // If paying with credits — validate owner has enough loyalty points
  if (paymentMethod === 'CREDITS') {
    const owner = await User.findByPk(ownerId);
    if (!owner || owner.loyaltyPoints < creditsUsed) {
      throw new Error(`Insufficient loyalty credits. You have ${owner?.loyaltyPoints ?? 0} points.`);
    }
    await owner.decrement('loyaltyPoints', { by: creditsUsed });
  }

  // Deactivate any existing active plan for this entity
  await OwnerBoostPlan.update(
    { isActive: false },
    {
      where: {
        ownerId,
        isActive: true,
        ...(storeId      ? { storeId }      : {}),
        ...(restaurantId ? { restaurantId } : {}),
      },
    }
  );

  // Calculate end date
  const endDate = new Date();
  endDate.setMonth(endDate.getMonth() + months);

  const boostPlan = await OwnerBoostPlan.create({
    ownerId,
    storeId:        storeId || null,
    restaurantId:   restaurantId || null,
    plan,
    startDate:      new Date(),
    endDate,
    isActive:       true,
    paidAmount:     paymentMethod === 'CASH' ? cfg.monthlyPrice * months : 0,
    billingCycle:   months === 1 ? 'MONTHLY' : months === 3 ? 'QUARTERLY' : 'YEARLY',
    transactionRef: transactionRef || null,
    creditsUsed:    creditsUsed || 0,
    maxBoostedProducts: cfg.maxProducts,
  });

  // Apply boost scores to the store/restaurant
  await applyBoostToEntity(storeId, restaurantId, plan);

  return boostPlan;
}

/**
 * deactivatePlan — Cancel a plan early.
 */
export async function deactivatePlan(planId, ownerId) {
  const plan = await OwnerBoostPlan.findOne({ where: { id: planId, ownerId } });
  if (!plan) throw new Error('Boost plan not found.');
  if (!plan.isActive) throw new Error('Plan is already inactive.');

  await plan.update({ isActive: false });
  await resetBoost(plan.storeId, plan.restaurantId);

  return { message: 'Plan deactivated and listing boost removed.' };
}

/**
 * getStatus — Current active plan for owner's store or restaurant.
 */
export async function getStatus(ownerId, storeId = null, restaurantId = null) {
  const where = { ownerId, isActive: true };
  if (storeId)      where.storeId = storeId;
  if (restaurantId) where.restaurantId = restaurantId;

  const activePlan = await OwnerBoostPlan.findOne({ where, order: [['createdAt', 'DESC']] });

  const daysLeft = activePlan?.endDate
    ? Math.max(0, Math.ceil((new Date(activePlan.endDate) - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  return {
    plan:          activePlan?.plan ?? 'FREE',
    isActive:      !!activePlan,
    endDate:       activePlan?.endDate ?? null,
    daysLeft,
    maxBoostedProducts: activePlan?.maxBoostedProducts ?? 0,
    analytics:     activePlan ? {
      impressions:      activePlan.impressions,
      clicksFromFeatured: activePlan.clicksFromFeatured,
      ordersFromFeatured: activePlan.ordersFromFeatured,
    } : null,
    availablePlans: getPlans(),
  };
}

/**
 * getAnalytics — Detailed boost analytics for owner dashboard.
 */
export async function getAnalytics(ownerId) {
  const plans = await OwnerBoostPlan.findAll({
    where: { ownerId },
    order: [['createdAt', 'DESC']],
    limit: 12,
  });

  return {
    currentPlan: plans.find(p => p.isActive) ?? null,
    history: plans,
    totalSpent: plans.reduce((s, p) => s + parseFloat(p.paidAmount || 0), 0),
    totalImpressions: plans.reduce((s, p) => s + (p.impressions || 0), 0),
    totalOrdersFromBoost: plans.reduce((s, p) => s + (p.ordersFromFeatured || 0), 0),
  };
}

/**
 * trackImpression — Increment impression counter when a featured store is shown.
 * Call this from the listing query handler (fire-and-forget).
 */
export async function trackImpression(storeId = null, restaurantId = null) {
  const where = { isActive: true };
  if (storeId)      where.storeId = storeId;
  if (restaurantId) where.restaurantId = restaurantId;

  await OwnerBoostPlan.increment('impressions', { where });
}

/**
 * expireOldPlans — Nightly cron: deactivate plans past their endDate.
 */
export async function expireOldPlans() {
  const expired = await OwnerBoostPlan.findAll({
    where: {
      isActive: true,
      endDate: { [Op.lt]: new Date() },
    },
  });

  for (const plan of expired) {
    await plan.update({ isActive: false });
    await resetBoost(plan.storeId, plan.restaurantId);
  }

  return { expiredPlans: expired.length };
}

// ── Utility ────────────────────────────────────────────────────────────────────

function getPlanFeatures(plan) {
  const features = {
    FREE:   ['Normal listing position', 'Basic analytics'],
    SILVER: ['Top 30% listing position', 'Featured badge', 'Up to 5 bonus-point products', 'Standard analytics'],
    GOLD:   ['Top 10% listing position', 'Gold TOP PICK badge', 'Up to 20 bonus-point products', 'Full analytics + export', 'Priority placement in search'],
  };
  return features[plan] || [];
}
