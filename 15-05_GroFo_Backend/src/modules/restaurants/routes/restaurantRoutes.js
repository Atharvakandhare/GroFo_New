import express from 'express';
const router = express.Router();
import * as restaurantController from '../controllers/restaurantController.js';
import * as adminController from '../controllers/adminController.js';
import * as couponController from '../controllers/couponController.js';
import { authenticate, authorize } from '../../../shared/middlewares/auth.middleware.js';

/**
 * Public Restaurant Discovery Routes
 */
router.get('/', restaurantController.getAllRestaurants);
router.post('/search', restaurantController.searchRestaurants);
router.get('/:id', restaurantController.getRestaurantDetails);

// --- Public Coupon API (used by consumer app) ---
router.post('/coupons/validate', couponController.validateCoupon);
router.get('/:restaurantId/coupons', couponController.getPublicCoupons);

/**
 * Admin Management Routes (Protected)
 */
router.get('/admin/pending', authenticate, authorize('ADMIN'), adminController.getPendingRestaurants);
router.post('/admin/approve', authenticate, authorize('ADMIN'), adminController.approveRestaurant);
router.post('/admin/reject', authenticate, authorize('ADMIN'), adminController.rejectRestaurant);
router.get('/admin/list', authenticate, authorize('ADMIN'), adminController.getAllRestaurantsAdmin);
router.get('/admin/details/:id', authenticate, authorize('ADMIN'), adminController.getRestaurantDetailsAdmin);
router.delete('/admin/:id', authenticate, authorize('ADMIN'), adminController.deleteRestaurantAdmin);

export default router;
