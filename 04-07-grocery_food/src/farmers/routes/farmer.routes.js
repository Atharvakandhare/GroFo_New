import express from "express";
import {
  addFarmProduct,
  getMyFarmProducts,
  getMyFarmOrders,
} from "../controllers/farmer.controller.js";
import {
  authenticate,
  authorize,
} from "../../common/middlewares/auth.middleware.js";
// import { uploadProductImage } from "../../common/middlewares/upload.middleware.js";
// import { uploadImage } from "../../common/middlewares/image.middleware.js";

const router = express.Router();

// All routes require authentication and FARMER or ADMIN role
router.use(authenticate, authorize("FARMER", "ADMIN"));

router.post("/products", addFarmProduct);
router.post("/products/mine", getMyFarmProducts);
router.post("/orders/mine", getMyFarmOrders);
// router.post("/products/upload-image", uploadProductImage, uploadImage);

export default router;
