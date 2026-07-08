import express from "express";
import restaurantRouter from "./restaurantRoutes.js";
import restaurantOwnerRouter from "./restaurantOwnerRoutes.js";
import driverRouter from "./driverRoutes.js";

const router = express.Router();

router.use("/restaurants", restaurantRouter);
router.use("/restaurant-owner", restaurantOwnerRouter);
router.use("/driver", driverRouter);

export default router;
