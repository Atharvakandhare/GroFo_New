import express from 'express';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} from '../controllers/cart.controller.js';
import { authenticate, authorize } from '../../../shared/middlewares/auth.middleware.js';

const router = express.Router();

// All cart routes require authentication (Customer)
router.use(authenticate);

router.get('/',                    getCart);
router.post('/',                   addToCart);
router.patch('/items/:itemId',     updateCartItem);
router.delete('/items/:itemId',    removeFromCart);
router.delete('/clear',            clearCart);

export default router;
