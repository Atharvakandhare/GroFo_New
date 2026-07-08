import * as boostService from '../shared/services/ownerBoost.service.js';
import Product from '../modules/grocery/models/product.model.js';
import Store from '../modules/grocery/models/store.model.js';

// ── Plans Listing ─────────────────────────────────────────────────────────────

/**
 * GET /api/owner-boost/plans
 * Public — lists available plans, pricing, and features.
 */
export const getPlans = async (req, res) => {
  try {
    return res.status(200).json({ success: true, plans: boostService.getPlans() });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ── Plan Status ───────────────────────────────────────────────────────────────

/**
 * GET /api/owner-boost/status
 * Owner — their current active plan + analytics.
 */
export const getStatus = async (req, res) => {
  try {
    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    const status = await boostService.getStatus(req.user.id, store?.id || null);
    return res.status(200).json({ success: true, ...status });
  } catch (err) {
    console.error('[getStatus]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ── Activate Plan ─────────────────────────────────────────────────────────────

/**
 * POST /api/owner-boost/activate
 * Body: { plan, months, paymentMethod, transactionRef, creditsUsed, restaurantId }
 *
 * Owner activates or upgrades their boost plan.
 * Supports both:
 *   paymentMethod = 'CASH'    → requires transactionRef
 *   paymentMethod = 'CREDITS' → deducts from owner's loyaltyPoints
 */
export const activatePlan = async (req, res) => {
  try {
    const { plan, months = 1, paymentMethod = 'CASH', transactionRef, creditsUsed = 0, restaurantId } = req.body;

    if (!plan) return res.status(400).json({ success: false, message: 'plan is required (SILVER or GOLD).' });
    if (plan === 'FREE') return res.status(400).json({ success: false, message: 'Cannot subscribe to FREE plan. It is the default.' });

    // Resolve storeId from the logged-in owner
    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    const storeId = store?.id || null;

    if (!storeId && !restaurantId) {
      return res.status(400).json({ success: false, message: 'No store or restaurant found for this owner.' });
    }

    const boostPlan = await boostService.activatePlan({
      ownerId:      req.user.id,
      plan,
      storeId,
      restaurantId: restaurantId || null,
      months:       parseInt(months),
      paymentMethod,
      transactionRef: transactionRef || null,
      creditsUsed:  parseInt(creditsUsed),
    });

    return res.status(201).json({
      success: true,
      message: `🚀 ${plan} boost plan is now active!`,
      boostPlan,
    });
  } catch (err) {
    console.error('[activatePlan]', err);
    return res.status(400).json({ success: false, message: err.message });
  }
};

// ── Deactivate Plan ───────────────────────────────────────────────────────────

/**
 * POST /api/owner-boost/deactivate/:planId
 * Owner cancels their current plan.
 */
export const deactivatePlan = async (req, res) => {
  try {
    const result = await boostService.deactivatePlan(req.params.planId, req.user.id);
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    console.error('[deactivatePlan]', err);
    return res.status(400).json({ success: false, message: err.message });
  }
};

// ── Boost Products ────────────────────────────────────────────────────────────

/**
 * GET /api/owner-boost/products
 * Returns all owner's products with their boost status.
 */
export const getBoostedProducts = async (req, res) => {
  try {
    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    if (!store) return res.status(404).json({ success: false, message: 'Store not found.' });

    const products = await Product.findAll({
      where: { storeId: store.id },
      attributes: ['id', 'name', 'price', 'isBoostedProduct', 'bonusPointsRate', 'isAvailable'],
      order: [['isBoostedProduct', 'DESC'], ['name', 'ASC']],
    });

    return res.status(200).json({ success: true, products });
  } catch (err) {
    console.error('[getBoostedProducts]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * PATCH /api/owner-boost/products/:productId
 * Body: { isBoostedProduct, bonusPointsRate }
 * Owner toggles bonus-point status on a product.
 * Validates against their plan's maxBoostedProducts limit.
 */
export const updateProductBoost = async (req, res) => {
  try {
    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    if (!store) return res.status(404).json({ success: false, message: 'Store not found.' });

    const product = await Product.findOne({ where: { id: req.params.productId, storeId: store.id } });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

    const { isBoostedProduct, bonusPointsRate } = req.body;

    // Check plan limit before enabling boost
    if (isBoostedProduct === true) {
      const status = await boostService.getStatus(req.user.id, store.id);
      if (status.maxBoostedProducts === 0) {
        return res.status(403).json({ success: false, message: 'Your current plan does not allow boosted products. Upgrade to SILVER or GOLD.' });
      }
      const currentBoosted = await Product.count({ where: { storeId: store.id, isBoostedProduct: true } });
      if (currentBoosted >= status.maxBoostedProducts) {
        return res.status(403).json({ success: false, message: `You can only boost up to ${status.maxBoostedProducts} products on your current plan.` });
      }
    }

    await product.update({
      isBoostedProduct: isBoostedProduct ?? product.isBoostedProduct,
      bonusPointsRate:  bonusPointsRate  ?? product.bonusPointsRate,
    });

    return res.status(200).json({ success: true, message: 'Product boost updated.', product });
  } catch (err) {
    console.error('[updateProductBoost]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ── Analytics ─────────────────────────────────────────────────────────────────

/**
 * GET /api/owner-boost/analytics
 * Full analytics history for the owner's boost plans.
 */
export const getAnalytics = async (req, res) => {
  try {
    const analytics = await boostService.getAnalytics(req.user.id);
    return res.status(200).json({ success: true, ...analytics });
  } catch (err) {
    console.error('[getAnalytics]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ── Admin: Expire Plans ───────────────────────────────────────────────────────

/**
 * POST /api/owner-boost/admin/expire
 * Trigger nightly expiry job manually (admin only).
 */
export const expirePlans = async (req, res) => {
  try {
    const result = await boostService.expireOldPlans();
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    console.error('[expirePlans]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};
