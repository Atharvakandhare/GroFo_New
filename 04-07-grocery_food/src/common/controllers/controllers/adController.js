import { RestaurantAd, Restaurant, RestaurantWallet, WalletTransaction, Order } from '../../../models/index.model.js';
import { Op, fn, col, literal } from 'sequelize';
import { sequelize } from '../../../config/database.js';

// ─── Helper: get or create wallet ─────────────────────────────────────────────

async function getOrCreateWallet(restaurantId, transaction) {
    let [wallet] = await RestaurantWallet.findOrCreate({
        where: { restaurantId },
        defaults: { restaurantId, balance: 0.00 },
        transaction,
    });
    return wallet;
}

// ─── WALLET ENDPOINTS ─────────────────────────────────────────────────────────

/**
 * GET /api/restaurant-owner/ads/wallet/:restaurantId
 * Get wallet balance and recent transaction history.
 */
export const getWallet = async (req, res, next) => {
    try {
        const { restaurantId } = req.params;
        const wallet = await getOrCreateWallet(restaurantId);
        const transactions = await WalletTransaction.findAll({
            where: { restaurantId },
            order: [['createdAt', 'DESC']],
            limit: 50,
        });
        res.json({ success: true, wallet, transactions });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/restaurant-owner/ads/wallet/topup
 * Add funds to restaurant wallet (simulated payment for development).
 * Body: { restaurantId, amount }
 */
export const topUpWallet = async (req, res, next) => {
    const t = await sequelize.transaction();
    try {
        const { restaurantId, amount } = req.body;
        if (!restaurantId || !amount || Number(amount) <= 0) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'restaurantId and a positive amount are required.' });
        }
        const parsedAmount = parseFloat(Number(amount).toFixed(2));
        if (parsedAmount < 100) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'Minimum top-up amount is ₹100.' });
        }

        const wallet = await getOrCreateWallet(restaurantId, t);
        const newBalance = parseFloat((parseFloat(wallet.balance) + parsedAmount).toFixed(2));
        await wallet.update({ balance: newBalance }, { transaction: t });

        await WalletTransaction.create({
            restaurantId,
            walletId: wallet.id,
            amount: parsedAmount,
            type: 'CREDIT',
            description: `Wallet top-up`,
            referenceId: `PAY-${Date.now()}`,
            balanceAfter: newBalance,
        }, { transaction: t });

        await t.commit();
        res.json({ success: true, message: `₹${parsedAmount} added to your wallet.`, balance: newBalance, wallet });
    } catch (error) {
        await t.rollback();
        next(error);
    }
};

// ─── ANALYTICS ENDPOINT ───────────────────────────────────────────────────────

/**
 * GET /api/restaurant-owner/ads/analytics/:restaurantId
 * Return aggregated ad performance stats for the restaurant.
 */
export const getAdAnalytics = async (req, res, next) => {
    try {
        const { restaurantId } = req.params;

        // Aggregate across all ads for this restaurant
        const [agg] = await RestaurantAd.findAll({
            where: { restaurantId },
            attributes: [
                [fn('SUM', col('impressions')), 'totalImpressions'],
                [fn('SUM', col('clicks')), 'totalClicks'],
                [fn('SUM', col('ordersGenerated')), 'totalOrders'],
                [fn('SUM', col('revenueGenerated')), 'totalRevenue'],
                [fn('SUM', col('totalSpend')), 'totalSpend'],
                [fn('COUNT', col('id')), 'totalCampaigns'],
            ],
            raw: true,
        });

        const activeAd = await RestaurantAd.findOne({
            where: { restaurantId, status: { [Op.in]: ['ACTIVE', 'PENDING'] } },
            order: [['createdAt', 'DESC']],
        });

        const wallet = await getOrCreateWallet(restaurantId);

        // CTR = clicks / impressions * 100
        const impr = parseInt(agg?.totalImpressions || 0);
        const clicks = parseInt(agg?.totalClicks || 0);
        const ctr = impr > 0 ? ((clicks / impr) * 100).toFixed(1) : '0.0';
        const roi = parseFloat(agg?.totalSpend || 0) > 0
            ? (((parseFloat(agg?.totalRevenue || 0) - parseFloat(agg?.totalSpend || 0)) / parseFloat(agg?.totalSpend || 0)) * 100).toFixed(0)
            : null;

        res.json({
            success: true,
            analytics: {
                totalImpressions: impr,
                totalClicks: clicks,
                totalOrders: parseInt(agg?.totalOrders || 0),
                totalRevenue: parseFloat(agg?.totalRevenue || 0),
                totalSpend: parseFloat(agg?.totalSpend || 0),
                totalCampaigns: parseInt(agg?.totalCampaigns || 0),
                ctr,
                roi,
            },
            activeAd: activeAd || null,
            walletBalance: parseFloat(wallet.balance),
        });
    } catch (error) {
        next(error);
    }
};

// ─── TRACKING ENDPOINT ────────────────────────────────────────────────────────

/**
 * POST /api/restaurant-owner/ads/:adId/track
 * Called by the customer app when a sponsored restaurant is shown (type=impression)
 * or clicked (type=click). For clicks, deducts CPC bid from wallet.
 * Body: { type: 'impression' | 'click' }
 */
export const trackAdEvent = async (req, res, next) => {
    const t = await sequelize.transaction();
    try {
        const { adId } = req.params;
        const { type } = req.body; // 'impression' or 'click'

        const ad = await RestaurantAd.findByPk(adId, { transaction: t });
        if (!ad || ad.status !== 'ACTIVE') {
            await t.rollback();
            return res.status(404).json({ success: false, message: 'Active ad not found.' });
        }

        if (type === 'impression') {
            await ad.increment('impressions', { transaction: t });
            await t.commit();
            return res.json({ success: true, event: 'impression' });
        }

        if (type === 'click') {
            if (ad.campaignType === 'CPC') {
                const wallet = await getOrCreateWallet(ad.restaurantId, t);
                const cpcBid = parseFloat(ad.cpcBid || 5.00);
                const currentBalance = parseFloat(wallet.balance);

                if (currentBalance < cpcBid) {
                    // Pause the ad — out of budget
                    await ad.update({ status: 'OUT_OF_BUDGET' }, { transaction: t });
                    await Restaurant.update({ isFeatured: false }, { where: { id: ad.restaurantId }, transaction: t });
                    await t.commit();
                    return res.json({ success: false, event: 'click', message: 'Ad paused — out of budget.' });
                }

                const newBalance = parseFloat((currentBalance - cpcBid).toFixed(2));
                await wallet.update({ balance: newBalance }, { transaction: t });
                await WalletTransaction.create({
                    restaurantId: ad.restaurantId,
                    walletId: wallet.id,
                    amount: cpcBid,
                    type: 'DEBIT',
                    description: `Ad click charge (${ad.adType})`,
                    referenceId: adId,
                    balanceAfter: newBalance,
                }, { transaction: t });

                await ad.increment(['clicks', 'totalSpend'], {
                    by: { clicks: 1, totalSpend: cpcBid },
                    transaction: t,
                });
            } else {
                await ad.increment('clicks', { transaction: t });
            }

            await t.commit();
            return res.json({ success: true, event: 'click' });
        }

        await t.rollback();
        return res.status(400).json({ success: false, message: 'type must be impression or click.' });
    } catch (error) {
        await t.rollback();
        next(error);
    }
};

// ─── OWNER ACTIONS ────────────────────────────────────────────────────────────

/**
 * GET /api/restaurant-owner/ads/:restaurantId
 * Owner fetches all their ad campaigns with analytics.
 */
export const getMyAds = async (req, res, next) => {
    try {
        const { restaurantId } = req.params;
        const ads = await RestaurantAd.findAll({
            where: { restaurantId },
            order: [['createdAt', 'DESC']],
        });
        res.json(ads);
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/restaurant-owner/ads
 * Owner submits a new CPC ad campaign.
 * Body: { restaurantId, dailyBudget?, cpcBid?, ownerNote? }
 */
export const submitAdRequest = async (req, res, next) => {
    const t = await sequelize.transaction();
    try {
        const { restaurantId, dailyBudget, cpcBid, ownerNote } = req.body;

        if (!restaurantId) {
            await t.rollback();
            return res.status(400).json({ success: false, message: 'restaurantId is required.' });
        }

        // Block duplicate active/pending requests
        const existing = await RestaurantAd.findOne({
            where: {
                restaurantId,
                status: { [Op.in]: ['PENDING', 'ACTIVE', 'PAUSED'] },
            },
            transaction: t,
        });
        if (existing) {
            await t.rollback();
            return res.status(409).json({
                success: false,
                message: `You already have a ${existing.status} ad campaign.`,
                existing,
            });
        }

        // Require minimum wallet balance for CPC
        const wallet = await getOrCreateWallet(restaurantId, t);
        const minBalance = parseFloat(cpcBid || 5.00);
        if (parseFloat(wallet.balance) < minBalance) {
            await t.rollback();
            return res.status(402).json({
                success: false,
                message: `Insufficient wallet balance. Please add at least ₹${minBalance} to launch an ad.`,
                balance: parseFloat(wallet.balance),
            });
        }

        const ad = await RestaurantAd.create({
            restaurantId,
            campaignType: 'CPC',
            adType: 'FEATURED_LISTING',
            status: 'PENDING',
            dailyBudget: dailyBudget ? parseFloat(dailyBudget) : null,
            cpcBid: cpcBid ? parseFloat(cpcBid) : 5.00,
            ownerNote: ownerNote || null,
        }, { transaction: t });

        await t.commit();
        res.status(201).json({ success: true, message: 'Ad request submitted! Awaiting admin approval.', ad });
    } catch (error) {
        await t.rollback();
        next(error);
    }
};

/**
 * POST /api/restaurant-owner/ads/cancel
 * Owner cancels/stops an ad campaign.
 */
export const cancelAd = async (req, res, next) => {
    try {
        const { adId, restaurantId } = req.body;

        if (!adId || !restaurantId) {
            return res.status(400).json({ success: false, message: 'adId and restaurantId are required.' });
        }

        const ad = await RestaurantAd.findOne({ where: { id: adId, restaurantId } });
        if (!ad) return res.status(404).json({ success: false, message: 'Ad campaign not found.' });

        if (!['PENDING', 'ACTIVE', 'PAUSED', 'OUT_OF_BUDGET'].includes(ad.status)) {
            return res.status(400).json({
                success: false,
                message: `Cannot cancel an ad campaign that is already ${ad.status}.`
            });
        }

        const oldStatus = ad.status;
        await ad.update({ status: 'CANCELLED' });

        if (['ACTIVE', 'PAUSED', 'OUT_OF_BUDGET'].includes(oldStatus)) {
            const otherActive = await RestaurantAd.count({
                where: { restaurantId, status: 'ACTIVE', id: { [Op.ne]: ad.id } }
            });
            if (otherActive === 0) {
                await Restaurant.update({ isFeatured: false }, { where: { id: restaurantId } });
            }
        }

        res.json({
            success: true,
            message: oldStatus === 'PENDING'
                ? 'Ad request cancelled.'
                : 'Ad campaign stopped.',
            ad
        });
    } catch (error) {
        next(error);
    }
};

// ─── Admin actions ────────────────────────────────────────────────────────────

/**
 * GET /api/restaurants/admin/ads
 * Admin lists all PENDING ad requests.
 */
export const getPendingAds = async (req, res, next) => {
    try {
        const ads = await RestaurantAd.findAll({
            where: { status: 'PENDING' },
            include: [{ model: Restaurant, as: 'restaurant', attributes: ['id', 'name', 'city', 'coverImageUrl', 'phoneNumber', 'rating', 'totalOrdersCount'] }],
            order: [['createdAt', 'ASC']],
        });
        res.json(ads);
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/restaurants/admin/ads/all
 * Admin lists ALL ads.
 */
export const getAllAds = async (req, res, next) => {
    try {
        const ads = await RestaurantAd.findAll({
            include: [{ model: Restaurant, as: 'restaurant', attributes: ['id', 'name', 'city', 'coverImageUrl', 'isFeatured'] }],
            order: [['createdAt', 'DESC']],
            limit: 100,
        });
        res.json(ads);
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/restaurants/admin/ads/approve
 * Admin approves a pending ad.
 */
export const approveAd = async (req, res, next) => {
    try {
        const { adId, adminNote } = req.body;
        if (!adId) return res.status(400).json({ success: false, message: 'adId is required.' });

        const ad = await RestaurantAd.findByPk(adId, {
            include: [{ model: Restaurant, as: 'restaurant' }],
        });
        if (!ad) return res.status(404).json({ success: false, message: 'Ad not found.' });
        if (ad.status !== 'PENDING') return res.status(400).json({ success: false, message: `Ad is already ${ad.status}.` });

        const startDate = new Date();
        await ad.update({ status: 'ACTIVE', startDate, adminNote: adminNote || null });
        await Restaurant.update({ isFeatured: true }, { where: { id: ad.restaurantId } });

        res.json({ success: true, message: `Ad approved! "${ad.restaurant?.name}" is now featured.`, ad });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/restaurants/admin/ads/reject
 * Admin rejects a pending ad.
 */
export const rejectAd = async (req, res, next) => {
    try {
        const { adId, adminNote } = req.body;
        if (!adId) return res.status(400).json({ success: false, message: 'adId is required.' });
        if (!adminNote || adminNote.trim().length < 5) {
            return res.status(400).json({ success: false, message: 'Please provide a rejection reason (min 5 characters).' });
        }

        const ad = await RestaurantAd.findByPk(adId);
        if (!ad) return res.status(404).json({ success: false, message: 'Ad not found.' });
        if (ad.status !== 'PENDING') return res.status(400).json({ success: false, message: `Ad is already ${ad.status}.` });

        await ad.update({ status: 'REJECTED', adminNote });
        res.json({ success: true, message: 'Ad request rejected.', ad });
    } catch (error) {
        next(error);
    }
};
