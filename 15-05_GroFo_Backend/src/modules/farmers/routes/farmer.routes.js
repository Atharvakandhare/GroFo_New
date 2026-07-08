import express from 'express';
import { 
    addFarmProduct, 
    getMyFarmProducts, 
    getMyFarmOrders 
} from '../controllers/farmer.controller.js';
import { authenticate, authorize } from '../../../shared/middlewares/auth.middleware.js';
import { uploadProductImage } from '../../../shared/middlewares/image.middleware.js';
import { uploadImage } from '../../../controllers/upload.controller.js';

const router = express.Router();

// All routes require authentication and FARMER or ADMIN role
router.use(authenticate, authorize('FARMER', 'ADMIN'));

router.post('/products',            addFarmProduct);
router.get('/products/mine',        getMyFarmProducts);
router.get('/orders/mine',          getMyFarmOrders);
router.post('/products/upload-image', uploadProductImage, uploadImage);

export default router;
