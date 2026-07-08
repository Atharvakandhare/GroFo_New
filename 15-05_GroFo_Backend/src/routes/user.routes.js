import express from 'express';
import { authenticate } from '../shared/middlewares/auth.middleware.js';
import { Order, User } from '../models/index.model.js';

const router = express.Router();

router.get('/stats', authenticate, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Fetch user points from DB
        const user = await User.findByPk(userId);
        const points = user?.loyaltyPoints || 0;
        
        // Count total orders for this customer
        const ordersCount = await Order.count({ where: { customerId: userId } });
        
        // Rank based on orders
        let rank = 0;
        if (ordersCount > 10) rank = 1;
        else if (ordersCount > 5) rank = 2;
        else if (ordersCount > 0) rank = 3;

        res.json({
            success: true,
            stats: {
                orders: ordersCount,
                points: points,
                rank: rank
            }
        });
    } catch (err) {
        console.error('Fetch Stats Error:', err);
        res.status(500).json({ success: false, message: 'Failed to fetch user stats.' });
    }
});

export default router;
