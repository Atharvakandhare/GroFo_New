import express from "express";
import {
  getPendingVerification,
  verifyProduct,
  getPendingFarmers,
  verifyFarmer,
} from "../controllers/verification.controller.js";
import {
  authenticate,
  authorize,
} from "../../common/middlewares/auth.middleware.js";

const router = express.Router();

// Only employees and admins can access verification routes
router.use(authenticate, authorize("EMPLOYEE", "ADMIN"));

// Product Verification
router.post("/pending", getPendingVerification);
router.post("/:productId", verifyProduct);

// Farmer Verification
router.post("/farmers/pending", getPendingFarmers);
router.post("/farmers/:farmerId", verifyFarmer);

export default router;
