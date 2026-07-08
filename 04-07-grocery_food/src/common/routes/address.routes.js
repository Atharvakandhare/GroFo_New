import express from "express";
import {
  addAddress,
  getAddresses,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from "../controllers/address.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = express.Router();

// All address routes require authentication
router.use(authenticate);

router.post("/", getAddresses);
router.post("/add", addAddress);
router.post("/:id/update", updateAddress);
router.post("/:id/delete", deleteAddress);
router.post("/:id/default", setDefaultAddress);

export default router;
