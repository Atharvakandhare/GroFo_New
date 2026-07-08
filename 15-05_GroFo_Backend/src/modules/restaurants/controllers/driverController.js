import { Order, Restaurant, User, Address, OrderItem, Dish, DriverProfile } from '../../../models/index.model.js';
import { Op } from 'sequelize';
import { io } from '../../../../app.js';

// 1. Available Tasks Discovery
export const getAvailableTasks = async (req, res, next) => {
    try {
        const driverId = req.user.id;
        
        const profile = await DriverProfile.findOne({ where: { userId: driverId } });
        
        if (profile && !profile.isAvailable) {
            return res.json([]);
        }

        const orders = await Order.findAll({
            where: { 
                status: { [Op.in]: ['ACCEPTED', 'PREPARING', 'READY'] }, 
                driverId: null 
            },
            include: [
                { model: Restaurant, as: 'restaurant' }, 
                { model: User, as: 'user' },
                { model: Address, as: 'deliveryAddress' },
                { model: OrderItem, as: 'orderItems', include: [{ model: Dish, as: 'dish' }] }
            ],
            attributes: { exclude: ['pickupOtp'] }, 
            order: [['createdAt', 'DESC']]
        });
        res.json(orders);
    } catch (error) {
        next(error);
    }
};

// 2. Driver Order History / Active Tasks
export const getDriverOrders = async (req, res, next) => {
    try {
        const driverId = req.user.id;
        const orders = await Order.findAll({
            where: { driverId },
            include: [
                { model: Restaurant, as: 'restaurant' }, 
                { model: User, as: 'user' },
                { model: Address, as: 'deliveryAddress' },
                { model: OrderItem, as: 'orderItems', include: [{ model: Dish, as: 'dish' }] }
            ],
            attributes: { exclude: ['pickupOtp'] }, 
            order: [['createdAt', 'DESC']]
        });
        res.json(orders);
    } catch (error) {
        next(error);
    }
};

// 3. Driver Earnings & Stats
export const getDriverStats = async (req, res, next) => {
    try {
        const driverId = req.user.id;
        const completedOrders = await Order.findAll({
            where: { driverId, status: 'DELIVERED' }
        });

        const totalDeliveries = completedOrders.length;
        const totalEarnings = completedOrders.reduce((sum, order) => {
            const earning = Math.round(order.grandTotal * 0.1 + 25);
            return sum + earning;
        }, 0);

        res.json({
            success: true,
            stats: {
                totalDeliveries,
                totalEarnings: `₹${totalEarnings.toLocaleString()}`
            }
        });
    } catch (error) {
        next(error);
    }
};

// 4. Update Online/Offline Status
export const updateOnlineStatus = async (req, res, next) => {
    try {
        const driverId = req.user.id;
        const { isOnline } = req.body;

        const [profile, created] = await DriverProfile.findOrCreate({
            where: { userId: driverId },
            defaults: { isAvailable: isOnline, vehicleType: 'BICYCLE' }
        });

        if (!created) {
            profile.isAvailable = isOnline;
            await profile.save();
        }

        res.json({ success: true, isOnline });
    } catch (error) {
        next(error);
    }
};

// 5. Real-time Location Tracking & Proximity
export const updateLocation = async (req, res, next) => {
    try {
        const driverId = req.user.id;
        const { orderId, latitude, longitude } = req.body;

        await DriverProfile.update(
            { currentLatitude: latitude, currentLongitude: longitude },
            { where: { userId: driverId } }
        );

        if (!orderId) return res.json({ success: true, tracking: false });

        const order = await Order.findByPk(orderId, {
            include: [{ model: Restaurant, as: 'restaurant' }]
        });

        if (!order || !order.restaurant || order.driverArrivedAtRestaurant) {
            return res.json({ success: true, tracking: true });
        }

        // Proximity Check Logic (150m)
        const toRad = x => x * Math.PI / 180;
        const R = 6371e3;
        const lat1 = parseFloat(order.restaurant.latitude || 0);
        const lon1 = parseFloat(order.restaurant.longitude || 0);

        const φ1 = toRad(lat1);
        const φ2 = toRad(latitude);
        const Δφ = toRad(latitude - lat1);
        const Δλ = toRad(longitude - lon1);
        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        
        if (R * c <= 150) {
            order.driverArrivedAtRestaurant = new Date();
            await order.save();
        }

        res.json({ success: true, tracking: true });
    } catch (error) {
        next(error);
    }
};

// 6. Accept Task
export const acceptTask = async (req, res, next) => {
    try {
        const driverId = req.user.id;
        const { orderId } = req.body;

        const order = await Order.findByPk(orderId);
        if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

        if (order.driverId) {
            return res.status(400).json({ success: false, message: 'This task has already been taken.' });
        }

        const advancedStatuses = ['PREPARING', 'PACKED', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED'];
        const updates = { driverId };

        // Only set status to ACCEPTED if it's not already in a more advanced state
        if (!advancedStatuses.includes(order.status)) {
            updates.status = 'ACCEPTED';
        }

        await order.update(updates);

        // Notify other drivers that this order is taken
        if (io) {
            io.emit('order_taken', { orderId });
        }

        res.json({ success: true, message: 'Task accepted successfully.', order });
    } catch (error) {
        next(error);
    }
};

// 7. Update Task Status
export const updateOrderStatus = async (req, res, next) => {
    try {
        const driverId = req.user.id;
        const { orderId, status, otp } = req.body;

        const order = await Order.findOne({ where: { id: orderId, driverId } });
        if (!order) return res.status(404).json({ success: false, message: 'Order not found or not assigned to you.' });

        if (status === 'PICKED_UP') {
            if (!otp || otp !== order.pickupOtp) {
                return res.status(400).json({ success: false, error: 'Invalid or missing Pickup OTP. Please get it from the restaurant.' });
            }
        }

        const updates = { status };
        if (status === 'PICKED_UP') updates.pickedUpAt = new Date();
        if (status === 'DELIVERED') updates.deliveredAt = new Date();
        
        await order.update(updates);

        res.json({ success: true, message: `Status updated to ${status}.`, order });
    } catch (error) {
        next(error);
    }
};
