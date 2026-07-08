import * as loyaltyService from '../shared/services/loyalty.service.js';

// ── Customer: Wallet ──────────────────────────────────────────────────────────

/**
 * GET /api/loyalty/wallet
 * Returns current balance, tier, progress and config.
 */
export const getWallet = async (req, res) => {
  try {
    const wallet = await loyaltyService.getWallet(req.user.id);
    return res.status(200).json({ success: true, wallet });
  } catch (err) {
    console.error('[getWallet]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ── Customer: History ─────────────────────────────────────────────────────────

/**
 * GET /api/loyalty/history?page=1&limit=20
 * Paginated ledger of all point transactions.
 */
export const getHistory = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const result = await loyaltyService.getHistory(req.user.id, page, limit);
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    console.error('[getHistory]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ── Customer: Redeem Preview ──────────────────────────────────────────────────

/**
 * POST /api/loyalty/redeem/preview
 * Body: { pointsToRedeem, orderTotal }
 * Returns discount amount without actually deducting — for checkout UI.
 */
export const previewRedeem = async (req, res) => {
  try {
    const { pointsToRedeem, orderTotal } = req.body;
    if (!pointsToRedeem || pointsToRedeem <= 0) {
      return res.status(400).json({ success: false, message: 'pointsToRedeem must be > 0' });
    }

    const config = await loyaltyService.getConfig();
    const user   = (await loyaltyService.getWallet(req.user.id));

    if (user.balance < pointsToRedeem) {
      return res.status(400).json({ success: false, message: `Insufficient points. You have ${user.balance}.` });
    }

    const maxDiscount    = orderTotal ? (parseFloat(orderTotal) * config.maxRedeemPct) / 100 : Infinity;
    const maxPoints      = Math.floor(maxDiscount * config.pointsPerRupee);
    const clampedPoints  = Math.min(pointsToRedeem, maxPoints);
    const discountAmount = clampedPoints / config.pointsPerRupee;

    return res.status(200).json({
      success: true,
      pointsToRedeem: clampedPoints,
      discountAmount: parseFloat(discountAmount.toFixed(2)),
      discountDisplay: `₹${discountAmount.toFixed(2)}`,
      pointsPerRupee: config.pointsPerRupee,
      maxRedeemPct: config.maxRedeemPct,
    });
  } catch (err) {
    console.error('[previewRedeem]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ── Customer: Tiers ───────────────────────────────────────────────────────────

/**
 * GET /api/loyalty/tiers
 * Public — returns tier definitions, thresholds, perks.
 */
export const getTiers = async (req, res) => {
  try {
    const config = await loyaltyService.getConfig();
    const tiers = [
      {
        name: 'BRONZE',
        threshold: 0,
        earnMultiplier: config.bronzeMultiplier,
        perks: ['1x earn rate'],
        badge: '🥉',
      },
      {
        name: 'SILVER',
        threshold: config.silverThreshold,
        earnMultiplier: config.silverMultiplier,
        perks: ['1.25x earn rate', 'Early access to deals'],
        badge: '🥈',
      },
      {
        name: 'GOLD',
        threshold: config.goldThreshold,
        earnMultiplier: config.goldMultiplier,
        perks: ['1.5x earn rate', 'Free delivery once/month', 'Priority support'],
        badge: '🥇',
      },
      {
        name: 'PLATINUM',
        threshold: config.platinumThreshold,
        earnMultiplier: config.platinumMultiplier,
        perks: ['2x earn rate', 'Exclusive offers', 'Free delivery always', 'Dedicated support'],
        badge: '💎',
      },
    ];
    return res.status(200).json({ success: true, tiers, pointsPerRupee: config.pointsPerRupee, earnRate: config.earnRate });
  } catch (err) {
    console.error('[getTiers]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ── Customer: Referral Code ───────────────────────────────────────────────────

/**
 * GET /api/loyalty/referral-code
 * Returns (or generates) the user's unique referral code.
 */
export const getReferralCode = async (req, res) => {
  try {
    const code = await loyaltyService.generateReferralCode(req.user.id);
    return res.status(200).json({ success: true, referralCode: code });
  } catch (err) {
    console.error('[getReferralCode]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ── Admin: Get Config ─────────────────────────────────────────────────────────

/**
 * GET /api/loyalty/admin/config
 * Returns all loyalty rate settings.
 */
export const getAdminConfig = async (req, res) => {
  try {
    const config = await loyaltyService.getConfig();
    return res.status(200).json({ success: true, config });
  } catch (err) {
    console.error('[getAdminConfig]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * PATCH /api/loyalty/admin/config
 * Body: any subset of config fields (earnRate, pointsPerRupee, etc.)
 * Admin only — updates the live loyalty configuration.
 */
export const updateAdminConfig = async (req, res) => {
  try {
    const config = await loyaltyService.updateConfig(req.body);
    return res.status(200).json({ success: true, message: 'Loyalty config updated.', config });
  } catch (err) {
    console.error('[updateAdminConfig]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * POST /api/loyalty/admin/expire
 * Manually trigger the points-expiry job (normally runs nightly).
 */
export const runExpiry = async (req, res) => {
  try {
    const result = await loyaltyService.expireOldPoints();
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    console.error('[runExpiry]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * POST /api/loyalty/admin/adjust
 * Body: { userId, points, description }
 * Admin manual credit/debit for a user.
 */
export const adminAdjust = async (req, res) => {
  try {
    const { userId, points, description = 'Admin adjustment' } = req.body;
    if (!userId || points === undefined) {
      return res.status(400).json({ success: false, message: 'userId and points are required.' });
    }
    const result = await loyaltyService.awardBonus(userId, points, 'ADMIN_ADJUST', description);
    return res.status(200).json({ success: true, message: `${points > 0 ? 'Credited' : 'Debited'} ${Math.abs(points)} points.`, ...result });
  } catch (err) {
    console.error('[adminAdjust]', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};
