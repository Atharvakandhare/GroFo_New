import express from "express";
import authRouter from "./auth.routes.js";
// import userRouter from "./user.routes.js";
import reviewRouter from "./review.routes.js";
import behaviorRouter from "./behavior.routes.js";

import cartRouter from "./cart.routes.js";
import orderRouter from "./order.routes.js";
import addressRouter from "./address.routes.js";

const router = express.Router();

router.use("/auth", authRouter);
// router.use("/user", userRouter);
router.use("/reviews", reviewRouter);
router.use("/behavior", behaviorRouter);
router.use("/cart", cartRouter);
router.use("/cart", cartRouter);
router.use("/orders", orderRouter);
router.use("/addresses", addressRouter);

export default router;
