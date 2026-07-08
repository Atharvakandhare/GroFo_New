import express from "express";
import {
  getSchedule,
  upsertSchedule,
  setTemporaryClose,
  setEarlyClose,
  setHoliday,
  createDeliverySlot,
  updateDeliverySlot,
  deleteDeliverySlot,
  getAvailableSlots,
  addPickupPoint,
  updatePickupPoint,
  deletePickupPoint,
  getPickupPoints,
} from "../controllers/storeSchedule.controller.js";
import {
  authenticate,
  authorize,
} from "../../common/middlewares/auth.middleware.js";

const router = express.Router();

// ── Public ───────────────────────────────────────────────────────────────────
router.post("/:storeId", getSchedule); // POST  /api/schedule/:storeId
router.post("/:storeId/slots", getAvailableSlots); // POST  /api/schedule/:storeId/slots?date=YYYY-MM-DD
router.post("/:storeId/pickup-points", getPickupPoints); // POST  /api/schedule/:storeId/pickup-points

// ── Owner ────────────────────────────────────────────────────────────────────
router.use(authenticate, authorize("OWNER", "ADMIN"));

router.post("/", upsertSchedule); // POST    /api/schedule
router.post("/temporary-close", setTemporaryClose); // POST   /api/schedule/temporary-close
router.post("/early-close", setEarlyClose); // POST   /api/schedule/early-close
router.post("/holiday", setHoliday); // POST   /api/schedule/holiday
router.post("/slots", createDeliverySlot); // POST   /api/schedule/slots
router.post("/slots/:slotId/update", updateDeliverySlot); // POST  /api/schedule/slots/:slotId
router.post("/slots/:slotId/delete", deleteDeliverySlot); // POST /api/schedule/slots/:slotId
router.post("/pickup-points", addPickupPoint); // POST   /api/schedule/pickup-points
router.post("/pickup-points/:pointId/update", updatePickupPoint); // POST  /api/schedule/pickup-points/:pointId
router.post("/pickup-points/:pointId/delete", deletePickupPoint); // POST /api/schedule/pickup-points/:pointId

export default router;
