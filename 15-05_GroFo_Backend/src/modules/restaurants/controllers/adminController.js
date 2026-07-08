import { Restaurant, Order, User } from '../../../models/index.model.js';

/**
 * Admin Controller
 * Handles administrative oversight for the entire platform.
 */

// 1. Get Pending Restaurants for Approval
export const getPendingRestaurants = async (req, res, next) => {
    try {
        const pending = await Restaurant.findAll({ 
            where: { status: 'PENDING_APPROVAL' },
            order: [['createdAt', 'DESC']]
        });
        res.json(pending);
    } catch (error) {
        next(error);
    }
};

// 2. Approve Restaurant
export const approveRestaurant = async (req, res, next) => {
    try {
        const { restaurantId, activationType } = req.body; // 'IMMEDIATE' or 'DELAYED'
        const restaurant = await Restaurant.findByPk(restaurantId);
        if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found' });
        
        if (activationType === 'DELAYED') {
            const DELAY_MS = 3 * 60 * 1000; 
            setTimeout(async () => {
                try {
                    const r = await Restaurant.findByPk(restaurantId);
                    if (r && r.status === 'PENDING_APPROVAL') {
                        await r.update({ status: 'ACTIVE' });
                    }
                } catch (timerErr) {
                    console.error(`[STAGGERED LIVE ERROR]`, timerErr);
                }
            }, DELAY_MS);

            return res.json({ 
                success: true, 
                message: 'Restaurant approved. Visibility delayed by 3 minutes.',
                scheduledLive: true
            });
        }

        await restaurant.update({ status: 'ACTIVE' });
        res.json({ success: true, message: 'Restaurant approved and is now LIVE.' });
    } catch (error) {
        next(error);
    }
};

// 3. Reject Restaurant
export const rejectRestaurant = async (req, res, next) => {
    try {
        const { restaurantId, reason } = req.body;
        if (!reason) return res.status(400).json({ success: false, message: 'Rejection reason required.' });

        const restaurant = await Restaurant.findByPk(restaurantId);
        if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found' });

        await restaurant.update({ status: 'REJECTED', rejectionReason: reason });
        res.json({ success: true, message: 'Restaurant application rejected.' });
    } catch (error) {
        next(error);
    }
};

// 4. List All Active Restaurants (Admin View)
export const getAllRestaurantsAdmin = async (req, res, next) => {
    try {
        const restaurants = await Restaurant.findAll({
            where: { status: 'ACTIVE' },
            attributes: ['id', 'name', 'cuisineTypes', 'city', 'phoneNumber', 'status']
        });
        res.json(restaurants);
    } catch (error) {
        next(error);
    }
};

// 5. Get Extended Restaurant Details & Stats (Admin View)
export const getRestaurantDetailsAdmin = async (req, res, next) => {
    try {
        const { id } = req.params;
        const restaurant = await Restaurant.findByPk(id);
        if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found' });

        const totalOrders = await Order.count({ where: { restaurantId: id } });
        const successfulOrders = await Order.count({ where: { restaurantId: id, status: 'DELIVERED' } });

        res.json({
            ...restaurant.toJSON(),
            stats: { totalOrders, successfulOrders }
        });
    } catch (error) {
        next(error);
    }
};

// 6. Delete Restaurant (Admin Power)
export const deleteRestaurantAdmin = async (req, res, next) => {
    try {
        const { id } = req.params;
        const restaurant = await Restaurant.findByPk(id);
        if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found' });
        
        await restaurant.destroy();
        res.json({ success: true, message: 'Restaurant deleted successfully' });
    } catch (error) {
        next(error);
    }
};
