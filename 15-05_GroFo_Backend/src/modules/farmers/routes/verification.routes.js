import express from 'express';
import { 
    getPendingVerification, 
    verifyProduct,
    getPendingFarmers,
    verifyFarmer
} from '../controllers/verification.controller.js';
import { authenticate, authorize } from '../../../shared/middlewares/auth.middleware.js';

const router = express.Router();

// Only employees and admins can access verification routes
router.use(authenticate, authorize('EMPLOYEE', 'ADMIN'));

// Product Verification
router.get('/pending',      getPendingVerification);
router.patch('/:productId', verifyProduct);

// Farmer Verification
router.get('/farmers/pending',    getPendingFarmers);
router.patch('/farmers/:farmerId', verifyFarmer);

export default router;
