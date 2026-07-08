import jwt from 'jsonwebtoken';
import { User } from '../models/index.model.js';

export const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.startsWith('Bearer ')
            ? authHeader.slice(7)
            : null;

        if (!token) {
            return res.status(401).json({ success: false, message: 'Access token required.' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findOne({ where: { id: decoded.id, isActive: true } });

        if (!user) {
            return res.status(401).json({ success: false, message: 'User not found or account deactivated.' });
        }

        req.user = user;
        next();
    } catch (err) {
        return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
    }
};

/**
 * Role-based access control middleware factory.
 * Must be used AFTER authenticate.
 *
 * Usage:
 *   router.get('/admin-only', authenticate, authorize('ADMIN'), handler)
 *   router.get('/staff',      authenticate, authorize('ADMIN', 'OWNER'), handler)
 *
 * @param {...string} roles - Allowed roles (e.g. 'ADMIN', 'DRIVER')
 */
export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required role(s): ${roles.join(', ')}.`,
    });
  }
  next();
};
