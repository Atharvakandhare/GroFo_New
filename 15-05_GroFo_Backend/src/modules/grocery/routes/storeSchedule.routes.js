import express from 'express';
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
} from '../controllers/storeSchedule.controller.js';
import { authenticate, authorize } from '../../../shared/middlewares/auth.middleware.js';

const router = express.Router();

// ── Public ───────────────────────────────────────────────────────────────────
router.get('/:storeId',                    getSchedule);          // GET  /api/schedule/:storeId
router.get('/:storeId/slots',              getAvailableSlots);    // GET  /api/schedule/:storeId/slots?date=YYYY-MM-DD
router.get('/:storeId/pickup-points',      getPickupPoints);      // GET  /api/schedule/:storeId/pickup-points

// ── Owner ────────────────────────────────────────────────────────────────────
router.use(authenticate, authorize('OWNER', 'ADMIN'));

router.put('/',                            upsertSchedule);              // PUT    /api/schedule
router.post('/temporary-close',            setTemporaryClose);           // POST   /api/schedule/temporary-close
router.post('/early-close',                setEarlyClose);               // POST   /api/schedule/early-close
router.post('/holiday',                    setHoliday);                  // POST   /api/schedule/holiday
router.post('/slots',                      createDeliverySlot);          // POST   /api/schedule/slots
router.patch('/slots/:slotId',             updateDeliverySlot);          // PATCH  /api/schedule/slots/:slotId
router.delete('/slots/:slotId',            deleteDeliverySlot);          // DELETE /api/schedule/slots/:slotId
router.post('/pickup-points',              addPickupPoint);              // POST   /api/schedule/pickup-points
router.patch('/pickup-points/:pointId',    updatePickupPoint);           // PATCH  /api/schedule/pickup-points/:pointId
router.delete('/pickup-points/:pointId',   deletePickupPoint);           // DELETE /api/schedule/pickup-points/:pointId

export default router;
