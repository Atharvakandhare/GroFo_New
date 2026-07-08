import express from "express";
const router = express.Router();
import * as driverController from "../controllers/driverController.js";
import {
  authenticate,
  authorize,
} from "../../common/middlewares/auth.middleware.js";

// All driver routes require a DRIVER role
router.use(authenticate);
router.use(authorize(["DRIVER", "ADMIN"]));

router.post("/tasks/available", driverController.getAvailableTasks);
router.post("/orders", driverController.getDriverOrders);
router.post("/stats", driverController.getDriverStats);
router.post("/status/online", driverController.updateOnlineStatus);
router.post("/tasks/accept", driverController.acceptTask);
router.post("/tasks/status", driverController.updateOrderStatus);

export default router;
