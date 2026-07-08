import express from "express";
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} from "../controllers/cart.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";

const router = express.Router();

// All cart routes require authentication (Customer)
router.use(authenticate);

router.post("/", getCart);
router.post("/add", addToCart);
router.post("/items/:itemId/update", updateCartItem);
router.post("/items/:itemId/delete", removeFromCart);
router.post("/clear", clearCart);

export default router;
