import {
  StoreSchedule,
  DeliverySlot,
  PickupPoint,
  Store,
  Order,
} from "../models/index.js";

import { Op } from "sequelize";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

// ─── Helper: get owner's store ────────────────────────────────────────────────
const getOwnerStore = (userId) => Store.findOne({ where: { ownerId: userId } });

// ─── Helper: compute store status from a store + today's schedule row ─────────
/**
 * Returns one of:
 *   'CLOSED_TEMPORARILY'  – owner has instantly shut down
 *   'CLOSED_TODAY'        – holiday or isOpen=false for today's day-of-week
 *   'CLOSING_SOON'        – within closingSoonMinutes of effective close time
 *   'ON_BREAK'            – currently within breakStart–breakEnd window
 *   'OPEN'
 */
export const computeStoreStatus = (store, scheduleRow) => {
  if (store.isTemporarilyClosed) return "CLOSED_TEMPORARILY";

  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  if (!scheduleRow || !scheduleRow.isOpen || scheduleRow.isHoliday)
    return "CLOSED_TODAY";

  const open = scheduleRow.openTime || "00:00";
  const effectiveClose =
    store.earlyCloseTime ?? scheduleRow.closeTime ?? "23:59";

  if (hhmm < open || hhmm >= effectiveClose) return "CLOSED_TODAY";

  // Break check
  if (scheduleRow.breakStart && scheduleRow.breakEnd) {
    if (hhmm >= scheduleRow.breakStart && hhmm < scheduleRow.breakEnd)
      return "ON_BREAK";
  }

  // Closing-soon check
  const [closeH, closeM] = effectiveClose.split(":").map(Number);
  const closingMinutes = closeH * 60 + closeM;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const thresholdMin = store.closingSoonMinutes ?? 30;

  if (
    closingMinutes - nowMinutes <= thresholdMin &&
    nowMinutes < closingMinutes
  )
    return "CLOSING_SOON";

  return "OPEN";
};

// ─── Get Schedule (Public) ────────────────────────────────────────────────────
/**
 * GET /api/schedule/:storeId
 * Returns the 7-day schedule plus real-time storeStatus.
 */
export const getSchedule = async (req, res) => {
  try {
    const store = await Store.findByPk(req.params.storeId, {
      attributes: [
        "id",
        "name",
        "isTemporarilyClosed",
        "temporaryCloseNote",
        "earlyCloseTime",
        "closingSoonMinutes",
        "openTime",
        "closeTime",
      ],
    });
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const schedule = await StoreSchedule.findAll({
      where: { storeId: store.id },
      order: [["dayOfWeek", "ASC"]],
    });

    const todayDow = new Date().getDay();
    const todaySchedule =
      schedule.find((s) => s.dayOfWeek === todayDow) || null;
    const storeStatus = computeStoreStatus(store, todaySchedule);

    // Effective close time for today (for display)
    const effectiveCloseToday =
      store.earlyCloseTime ??
      todaySchedule?.closeTime ??
      store.closeTime ??
      null;

    return res.status(200).json({
      success: true,
      storeStatus,
      closingSoonMinutes: store.closingSoonMinutes,
      isTemporarilyClosed: store.isTemporarilyClosed,
      temporaryCloseNote: store.temporaryCloseNote,
      earlyCloseTime: store.earlyCloseTime,
      effectiveCloseToday,
      today: DAY_NAMES[todayDow],
      schedule,
    });
  } catch (err) {
    console.error("[getSchedule]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch schedule.",
      error: err.message,
    });
  }
};

// ─── Upsert Schedule (Owner) ──────────────────────────────────────────────────
/**
 * PUT /api/schedule
 * Body: { schedule: [ { dayOfWeek, isOpen, openTime, closeTime, breakStart?, breakEnd? } ] }
 * Upserts all 7 days in one call.
 */
export const upsertSchedule = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const { schedule } = req.body;
    if (!Array.isArray(schedule) || schedule.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "`schedule` array is required." });
    }

    const results = await Promise.all(
      schedule.map(async (day) => {
        const {
          dayOfWeek,
          isOpen,
          openTime,
          closeTime,
          breakStart,
          breakEnd,
          isHoliday,
          holidayNote,
        } = day;
        if (dayOfWeek == null || dayOfWeek < 0 || dayOfWeek > 6)
          return { error: `Invalid dayOfWeek: ${dayOfWeek}` };

        const [row] = await StoreSchedule.upsert({
          storeId: store.id,
          dayOfWeek,
          isOpen: isOpen ?? true,
          openTime: openTime ?? "09:00",
          closeTime: closeTime ?? "21:00",
          breakStart: breakStart ?? null,
          breakEnd: breakEnd ?? null,
          isHoliday: isHoliday ?? false,
          holidayNote: holidayNote ?? null,
        });
        return row;
      }),
    );

    return res
      .status(200)
      .json({ success: true, message: "Schedule saved.", schedule: results });
  } catch (err) {
    console.error("[upsertSchedule]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to save schedule.",
      error: err.message,
    });
  }
};

// ─── Temporary Close Toggle (Owner) ──────────────────────────────────────────
/**
 * POST /api/schedule/temporary-close
 * Body: { isTemporarilyClosed: bool, temporaryCloseNote?: string }
 * Instantly shuts down or re-opens the store.
 */
export const setTemporaryClose = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const { isTemporarilyClosed, temporaryCloseNote } = req.body;
    if (typeof isTemporarilyClosed !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "`isTemporarilyClosed` (boolean) is required.",
      });
    }

    await store.update({
      isTemporarilyClosed,
      temporaryCloseNote: isTemporarilyClosed
        ? (temporaryCloseNote ?? null)
        : null,
    });

    return res.status(200).json({
      success: true,
      message: isTemporarilyClosed
        ? "🔴 Store closed temporarily."
        : "🟢 Store re-opened.",
      isTemporarilyClosed: store.isTemporarilyClosed,
      temporaryCloseNote: store.temporaryCloseNote,
    });
  } catch (err) {
    console.error("[setTemporaryClose]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Early Close (Owner) ──────────────────────────────────────────────────────
/**
 * POST /api/schedule/early-close
 * Body: { earlyCloseTime: 'HH:MM' | null }
 * Sets an ad-hoc early close for today. Pass null to clear it.
 */
export const setEarlyClose = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const { earlyCloseTime } = req.body;

    // Validate HH:MM format
    if (earlyCloseTime !== null && earlyCloseTime !== undefined) {
      if (!/^\d{2}:\d{2}$/.test(earlyCloseTime)) {
        return res.status(400).json({
          success: false,
          message: "`earlyCloseTime` must be in HH:MM format.",
        });
      }
    }

    await store.update({ earlyCloseTime: earlyCloseTime ?? null });

    return res.status(200).json({
      success: true,
      message: earlyCloseTime
        ? `⏰ Store will close early today at ${earlyCloseTime}.`
        : "✅ Early close cleared — store will follow its regular schedule.",
      earlyCloseTime: store.earlyCloseTime,
    });
  } catch (err) {
    console.error("[setEarlyClose]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Set Holiday (Owner) ──────────────────────────────────────────────────────
/**
 * POST /api/schedule/holiday
 * Body: { dayOfWeek: 0-6, isHoliday: bool, holidayNote?: string }
 */
export const setHoliday = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const { dayOfWeek, isHoliday, holidayNote } = req.body;
    if (dayOfWeek == null || dayOfWeek < 0 || dayOfWeek > 6) {
      return res
        .status(400)
        .json({ success: false, message: "`dayOfWeek` (0–6) is required." });
    }

    const [row] = await StoreSchedule.upsert({
      storeId: store.id,
      dayOfWeek,
      isHoliday: !!isHoliday,
      holidayNote: isHoliday ? (holidayNote ?? null) : null,
    });

    return res.status(200).json({
      success: true,
      message: isHoliday
        ? `${DAY_NAMES[dayOfWeek]} marked as holiday.`
        : `${DAY_NAMES[dayOfWeek]} holiday cleared.`,
      schedule: row,
    });
  } catch (err) {
    console.error("[setHoliday]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Create Delivery Slot (Owner) ─────────────────────────────────────────────
/**
 * POST /api/schedule/slots
 * Body: { label, startTime, endTime, dayOfWeek?, maxOrders? }
 */
export const createDeliverySlot = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const { label, startTime, endTime, dayOfWeek, maxOrders } = req.body;
    if (!label || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: "`label`, `startTime`, and `endTime` are required.",
      });
    }

    const slot = await DeliverySlot.create({
      storeId: store.id,
      label,
      startTime,
      endTime,
      dayOfWeek: dayOfWeek ?? null,
      maxOrders: maxOrders ?? 20,
      isActive: true,
    });

    return res
      .status(201)
      .json({ success: true, message: "Delivery slot created.", slot });
  } catch (err) {
    console.error("[createDeliverySlot]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Update Delivery Slot (Owner) ─────────────────────────────────────────────
export const updateDeliverySlot = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const slot = await DeliverySlot.findOne({
      where: { id: req.params.slotId, storeId: store.id },
    });
    if (!slot)
      return res
        .status(404)
        .json({ success: false, message: "Slot not found." });

    const allowed = [
      "label",
      "startTime",
      "endTime",
      "dayOfWeek",
      "maxOrders",
      "isActive",
    ];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });

    await slot.update(updates);
    return res
      .status(200)
      .json({ success: true, message: "Slot updated.", slot });
  } catch (err) {
    console.error("[updateDeliverySlot]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Delete Delivery Slot (Owner) ─────────────────────────────────────────────
export const deleteDeliverySlot = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const slot = await DeliverySlot.findOne({
      where: { id: req.params.slotId, storeId: store.id },
    });
    if (!slot)
      return res
        .status(404)
        .json({ success: false, message: "Slot not found." });

    await slot.update({ isActive: false });
    return res
      .status(200)
      .json({ success: true, message: "Delivery slot deactivated." });
  } catch (err) {
    console.error("[deleteDeliverySlot]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Get Available Slots for a Store + Date (Public) ─────────────────────────
/**
 * GET /api/schedule/:storeId/slots?date=YYYY-MM-DD
 * Returns all active slots for the given date, annotated with remaining capacity.
 */
export const getAvailableSlots = async (req, res) => {
  try {
    const store = await Store.findByPk(req.params.storeId);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const dateStr = req.query.date; // e.g. '2026-04-10'
    if (!dateStr)
      return res.status(400).json({
        success: false,
        message: "`date` query param is required (YYYY-MM-DD).",
      });

    const date = new Date(dateStr);
    const dayOfWeek = date.getDay();

    // Check if store is open that day
    const scheduleRow = await StoreSchedule.findOne({
      where: { storeId: store.id, dayOfWeek },
    });
    if (scheduleRow?.isHoliday || scheduleRow?.isOpen === false) {
      return res.status(200).json({
        success: true,
        open: false,
        message: "Store is closed on this day.",
        slots: [],
      });
    }

    // Fetch slots for that day-of-week or all-day slots (dayOfWeek=null)
    const slots = await DeliverySlot.findAll({
      where: {
        storeId: store.id,
        isActive: true,
        dayOfWeek: { [Op.or]: [dayOfWeek, null] },
      },
      order: [["startTime", "ASC"]],
    });

    // For each slot, count already-placed orders on that date + slot
    const enriched = await Promise.all(
      slots.map(async (slot) => {
        const bookedCount = await Order.count({
          where: {
            storeId: store.id,
            scheduledSlotId: slot.id,
            scheduledDate: dateStr,
            status: { [Op.notIn]: ["CANCELLED", "REJECTED"] },
          },
        });
        return {
          ...slot.toJSON(),
          bookedCount,
          remainingCapacity: Math.max(0, slot.maxOrders - bookedCount),
          isFull: bookedCount >= slot.maxOrders,
        };
      }),
    );

    return res
      .status(200)
      .json({ success: true, open: true, date: dateStr, slots: enriched });
  } catch (err) {
    console.error("[getAvailableSlots]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch slots.",
      error: err.message,
    });
  }
};

// ─── Add Pickup Point (Owner) ─────────────────────────────────────────────────
export const addPickupPoint = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const { name, address, latitude, longitude, openTime, closeTime } =
      req.body;
    if (!name)
      return res
        .status(400)
        .json({ success: false, message: "`name` is required." });

    const point = await PickupPoint.create({
      storeId: store.id,
      name,
      address: address ?? null,
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      openTime: openTime ?? null,
      closeTime: closeTime ?? null,
      isActive: true,
    });

    return res
      .status(201)
      .json({ success: true, message: "Pickup point added.", point });
  } catch (err) {
    console.error("[addPickupPoint]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Update Pickup Point (Owner) ──────────────────────────────────────────────
export const updatePickupPoint = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const point = await PickupPoint.findOne({
      where: { id: req.params.pointId, storeId: store.id },
    });
    if (!point)
      return res
        .status(404)
        .json({ success: false, message: "Pickup point not found." });

    const allowed = [
      "name",
      "address",
      "latitude",
      "longitude",
      "openTime",
      "closeTime",
      "isActive",
    ];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });

    await point.update(updates);
    return res
      .status(200)
      .json({ success: true, message: "Pickup point updated.", point });
  } catch (err) {
    console.error("[updatePickupPoint]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Delete Pickup Point (Owner) ──────────────────────────────────────────────
export const deletePickupPoint = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const point = await PickupPoint.findOne({
      where: { id: req.params.pointId, storeId: store.id },
    });
    if (!point)
      return res
        .status(404)
        .json({ success: false, message: "Pickup point not found." });

    await point.update({ isActive: false });
    return res
      .status(200)
      .json({ success: true, message: "Pickup point deactivated." });
  } catch (err) {
    console.error("[deletePickupPoint]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Get Pickup Points for a Store (Public) ───────────────────────────────────
export const getPickupPoints = async (req, res) => {
  try {
    const store = await Store.findByPk(req.params.storeId);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const points = await PickupPoint.findAll({
      where: { storeId: store.id, isActive: true },
      order: [["name", "ASC"]],
    });

    return res
      .status(200)
      .json({ success: true, total: points.length, points });
  } catch (err) {
    console.error("[getPickupPoints]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};
