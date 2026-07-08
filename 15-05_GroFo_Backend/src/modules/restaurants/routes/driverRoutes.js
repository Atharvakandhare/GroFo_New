import express from 'express';
const router = express.Router();
import * as driverController from '../controllers/driverController.js';
import { authenticate, authorize } from '../../../shared/middlewares/auth.middleware.js';

// All driver routes require a DRIVER role
router.use(authenticate);
router.use(authorize(['DRIVER', 'ADMIN']));

router.get('/tasks/available', driverController.getAvailableTasks);
router.get('/orders', driverController.getDriverOrders);
router.get('/stats', driverController.getDriverStats);
router.post('/status/online', driverController.updateOnlineStatus);
router.post('/tasks/accept', driverController.acceptTask);
router.patch('/tasks/status', driverController.updateOrderStatus);

export default router;
