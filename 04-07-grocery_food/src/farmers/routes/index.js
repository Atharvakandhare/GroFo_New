import express from "express";
import farmerRouter from "./farmer.routes.js";
import verificationRouter from "./verification.routes.js";

const router = express.Router();

router.use("/farmer", farmerRouter);
router.use("/verify", verificationRouter);

export default router;
