import express from 'express';
const router = express.Router();
import * as restaurantOwnerController from '../controllers/restaurantOwnerController.js';
import * as couponController from '../controllers/couponController.js';
import * as analyticsController from '../controllers/analyticsController.js';
import { authenticate, authorize, verifyRestaurantOwnership } from '../../../shared/middlewares/auth.middleware.js';
import { uploadRestaurant, uploadDish } from '../../../shared/middlewares/image.middleware.js';

// All owner routes require a OWNER or ADMIN role
router.use(authenticate);
router.use(authorize(['OWNER', 'ADMIN']));

router.get('/profile', restaurantOwnerController.getProfile);
router.post('/profile', uploadRestaurant.single('coverImage'), restaurantOwnerController.createProfile);
router.put('/profile', uploadRestaurant.single('coverImage'), restaurantOwnerController.updateProfile);
router.patch('/status', restaurantOwnerController.updateStatus);

router.get('/categories/:restaurantId', verifyRestaurantOwnership, restaurantOwnerController.getCategories);
router.post('/categories', verifyRestaurantOwnership, restaurantOwnerController.upsertCategory);
router.patch('/categories/toggle-status', restaurantOwnerController.toggleCategory); 
router.delete('/categories/:id', restaurantOwnerController.deleteCategory); 

router.get('/menu/:restaurantId', verifyRestaurantOwnership, restaurantOwnerController.getFullMenu);
router.post('/dishes', uploadDish.any(), verifyRestaurantOwnership, restaurantOwnerController.upsertDish);
router.put('/dishes/:id/availability', restaurantOwnerController.toggleDish);
router.put('/dishes/:id/schedule', verifyRestaurantOwnership, restaurantOwnerController.updateDishSchedule);
router.delete('/dishes/:id', restaurantOwnerController.deleteDish);

router.get('/schedules/:restaurantId', verifyRestaurantOwnership, restaurantOwnerController.getSchedules);
router.post('/schedules', verifyRestaurantOwnership, restaurantOwnerController.upsertSchedule);
router.delete('/schedules/:id', restaurantOwnerController.deleteSchedule);

router.get('/audit-logs/:restaurantId', verifyRestaurantOwnership, restaurantOwnerController.getAuditLogs);

// AI & Search Features
router.get('/image-search', restaurantOwnerController.imageSearch);
router.get('/google-search', restaurantOwnerController.googleSearch);
router.post('/generate-description', restaurantOwnerController.generateDescription);

// Coupon Management
router.get('/coupons/:restaurantId', verifyRestaurantOwnership, couponController.getCoupons);
router.post('/coupons', verifyRestaurantOwnership, couponController.upsertCoupon);
router.delete('/coupons/:id', verifyRestaurantOwnership, couponController.deleteCoupon);
router.put('/coupons/toggle', verifyRestaurantOwnership, couponController.toggleCoupon);

// Analytics
router.get('/analytics', analyticsController.getAnalytics);

export default router;
