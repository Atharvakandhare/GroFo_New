import express from "express";
import storeRouter from "./store.routes.js";
import categoryRouter from "./category.routes.js";
import productRouter from "./product.routes.js";
import variantRouter from "./variant.routes.js";
import scheduleRouter from "./storeSchedule.routes.js";

const router = express.Router();

router.use("/stores", storeRouter);
router.use("/categories", categoryRouter);
router.use("/products", productRouter);
router.use("/variants", variantRouter);
router.use("/schedule", scheduleRouter);

export default router;
