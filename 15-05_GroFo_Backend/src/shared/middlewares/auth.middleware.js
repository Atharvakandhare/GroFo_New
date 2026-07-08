import jwt from 'jsonwebtoken';
import { User, Restaurant } from '../../models/index.model.js';

export const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'] || req.headers['Authorization'];
        const token = authHeader && authHeader.startsWith('Bearer ')
            ? authHeader.slice(7)
            : null;

        if (!token) {
            return res.status(401).json({ success: false, message: 'Access token required.' });
        }

        // ── Debug: log first 30 chars of token and secret key presence ──────
        console.log('[authenticate] token prefix :', token.slice(0, 30) + '…');
        console.log('[authenticate] JWT_SECRET set:', !!process.env.JWT_SECRET, '| length:', process.env.JWT_SECRET?.length);
        // ─────────────────────────────────────────────────────────────────────

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findOne({ where: { id: decoded.id, isActive: true } });

        if (!user) {
            return res.status(401).json({ success: false, message: 'User not found or account deactivated.' });
        }

        req.user = user;
        next();
    } catch (err) {
        console.error('[authenticate] Token verification failed:', err.message);
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json({ success: false, message: 'Token expired.', code: 'TOKEN_EXPIRED' });
        }
        return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
    }
};

/**
 * Role-based access control middleware factory.
 */
export const authorize = (...roles) => (req, res, next) => {
  // Support both authorize('ADMIN') and authorize(['ADMIN'])
  const allowedRoles = Array.isArray(roles[0]) ? roles[0] : roles;
  
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required role(s): ${allowedRoles.join(', ')}.`,
    });
  }
  next();
};

/**
 * Checks if the logged-in user owns the restaurant
 */
export const verifyRestaurantOwnership = async (req, res, next) => {
    try {
        const ownerId = req.user.id;
        const restaurantId = req.params?.restaurantId || req.body?.restaurantId || req.query?.restaurantId || '';

        if (!restaurantId) {
            return res.status(400).json({ success: false, message: 'restaurantId is required for this operation.' });
        }

        const restaurant = await Restaurant.findOne({ where: { id: restaurantId, ownerId } });

        if (!restaurant && req.user.role !== 'ADMIN') {
            return res.status(403).json({ success: false, message: 'Access Denied. You do not have ownership rights to this restaurant.' });
        }

        // Attach restaurant instance to req for downstream reuse
        req.managedRestaurant = restaurant;
        next();
    } catch (error) {
        next(error);
    }
};
