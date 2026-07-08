import { Op } from "sequelize";
import { UserEvent, UserProfile, Order, OrderItem } from "../models/index.js";
import { Product } from "../../grocery/models/index.js";
import { Dish } from "../../restaurants/models/index.js";

import { sequelize } from "../config/database.js";

// ─── Constants ────────────────────────────────────────────────────────────────
const COMPUTE_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes
const LOOKBACK_DAYS = 90; // only process events from last 90 days
const MIN_EVENTS = 1; // minimum events before computing a profile

const DAY_NAMES = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

const TIME_BUCKETS = {
  morning: [5, 11], // 05:00 – 11:59
  afternoon: [12, 16], // 12:00 – 16:59
  evening: [17, 20], // 17:00 – 20:59
  night: [21, 4], // 21:00 – 04:59  (wraps)
};

/** Map an hour (0-23) to a named time bucket. */
const hourToBucket = (hour) => {
  if (hour >= 5 && hour <= 11) return "morning";
  if (hour >= 12 && hour <= 16) return "afternoon";
  if (hour >= 17 && hour <= 20) return "evening";
  return "night";
};

/** Mode of an array (most frequent value). */
const mode = (arr) => {
  if (!arr.length) return null;
  const freq = {};
  arr.forEach((v) => {
    freq[v] = (freq[v] || 0) + 1;
  });
  return Object.keys(freq).reduce((a, b) => (freq[a] > freq[b] ? a : b));
};

/** Days between two Date objects (absolute). */
const daysBetween = (a, b) => Math.abs((b - a) / (1000 * 60 * 60 * 24));

// ─── Core compute function ────────────────────────────────────────────────────
/**
 * Build a fresh UserProfile from raw events + order history for one user.
 * Upserts into the UserProfiles table when done.
 *
 * @param {string} userId - User UUID
 */
export const computeUserProfile = async (userId) => {
  const since = new Date(Date.now() - LOOKBACK_DAYS * 24 * 60 * 60 * 1000);

  // ── 1. Load raw events ────────────────────────────────────────────────────
  const events = await UserEvent.findAll({
    where: { userId, createdAt: { [Op.gte]: since } },
    order: [["createdAt", "ASC"]],
    raw: true,
  });

  if (events.length < MIN_EVENTS) return; // nothing to compute yet

  // ── 2. Category frequency (from PURCHASE events) ──────────────────────────
  const categoryFrequency = {};
  events
    .filter((e) => e.eventType === "PURCHASE" && e.category)
    .forEach((e) => {
      const cat = e.category.toLowerCase();
      categoryFrequency[cat] = (categoryFrequency[cat] || 0) + 1;
    });

  // ── 3. Product affinity ───────────────────────────────────────────────────
  // Gather per-product metrics
  const productMetrics = {}; // { productId: { purchases, views, lastTs } }

  events.forEach((e) => {
    if (!e.productId) return;
    if (!productMetrics[e.productId]) {
      productMetrics[e.productId] = { purchases: 0, views: 0, lastTs: 0 };
    }
    const m = productMetrics[e.productId];
    if (e.eventType === "PURCHASE") m.purchases += 1;
    if (e.eventType === "VIEW_PRODUCT") m.views += 1;
    if (e.eventType === "ADD_TO_CART") m.purchases += 0.3; // treat cart add as soft signal
    const ts = new Date(e.createdAt).getTime();
    if (ts > m.lastTs) m.lastTs = ts;
  });

  const productAffinity = {};
  const now = Date.now();
  Object.entries(productMetrics).forEach(([pid, m]) => {
    const daysSince = (now - m.lastTs) / (1000 * 60 * 60 * 24);
    const recencyScore = 1 / (1 + daysSince);
    const score = m.purchases * 0.5 + m.views * 0.2 + recencyScore * 0.3;
    productAffinity[pid] = Math.min(1, parseFloat(score.toFixed(4)));
  });

  // ── 4. Shopping patterns ──────────────────────────────────────────────────
  const purchaseOrders = await Order.findAll({
    where: {
      customerId: userId,
      status: "DELIVERED",
      createdAt: { [Op.gte]: since },
    },
    attributes: ["createdAt"],
    order: [["createdAt", "ASC"]],
    raw: true,
  });

  const orderDates = purchaseOrders.map((o) => new Date(o.createdAt));
  const orderDays = orderDates.map((d) => DAY_NAMES[d.getDay()]);
  const orderHours = orderDates.map((d) => d.getHours());

  // Average days between consecutive orders
  let avgDaysBetweenOrders = null;
  if (orderDates.length >= 2) {
    const gaps = [];
    for (let i = 1; i < orderDates.length; i++) {
      gaps.push(daysBetween(orderDates[i - 1], orderDates[i]));
    }
    avgDaysBetweenOrders = parseFloat(
      (gaps.reduce((s, g) => s + g, 0) / gaps.length).toFixed(1),
    );
  }

  const shoppingPatterns = {
    preferredDays: orderDays.length
      ? [...new Set([mode(orderDays)].filter(Boolean))]
      : [],
    preferredTimeOfDay: orderHours.length
      ? hourToBucket(mode(orderHours))
      : null,
    avgDaysBetweenOrders,
    lastOrderDate: orderDates.length
      ? orderDates[orderDates.length - 1].toISOString().split("T")[0]
      : null,
  };

  // ── 5. Co-occurrences ─────────────────────────────────────────────────────
  // Find products that appear together in the same order
  const recentOrders = await Order.findAll({
    where: {
      customerId: userId,
      status: "DELIVERED",
      createdAt: { [Op.gte]: since },
    },
    include: [
      {
        model: OrderItem,
        as: "items",
        include: [
          { model: Product, as: "product", attributes: ["id", "name"] },
          { model: Dish, as: "dish", attributes: ["id", "name"] },
        ],
      },
    ],
  });

  const coOccurrences = {};
  recentOrders.forEach((order) => {
    const items = order.items || [];
    const names = items
      .map((i) => (i.product?.name || i.dish?.name)?.toLowerCase())
      .filter(Boolean);

    names.forEach((anchor) => {
      if (!coOccurrences[anchor]) coOccurrences[anchor] = {};
      names.forEach((related) => {
        if (related !== anchor) {
          coOccurrences[anchor][related] =
            (coOccurrences[anchor][related] || 0) + 1;
        }
      });
    });
  });

  // Convert co-occurrence counters to top-3 sorted arrays
  const coOccurrencesSorted = {};
  Object.entries(coOccurrences).forEach(([anchor, related]) => {
    coOccurrencesSorted[anchor] = Object.entries(related)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name);
  });

  // ── 6. Upsert profile ─────────────────────────────────────────────────────
  await UserProfile.upsert({
    userId,
    categoryFrequency,
    productAffinity,
    shoppingPatterns,
    coOccurrences: coOccurrencesSorted,
    lastComputedAt: new Date(),
  });

  console.log(`[profileCompute] ✅ Profile updated for user ${userId}`);
};

// ─── Batch job ────────────────────────────────────────────────────────────────
/**
 * Find all users who have had events in the last LOOKBACK_DAYS and recompute
 * their profiles. Runs sequentially to avoid overloading the DB.
 */
export const runProfileComputeJob = async () => {
  console.log("[profileCompute] 🔄 Starting batch profile compute...");
  const start = Date.now();

  try {
    const since = new Date(Date.now() - LOOKBACK_DAYS * 24 * 60 * 60 * 1000);

    // Find distinct users with recent activity
    const rows = await UserEvent.findAll({
      attributes: [
        [sequelize.fn("DISTINCT", sequelize.col("userId")), "userId"],
      ],
      where: { createdAt: { [Op.gte]: since } },
      raw: true,
    });

    const userIds = rows.map((r) => r.userId).filter(Boolean);
    console.log(
      `[profileCompute] Computing profiles for ${userIds.length} active user(s)...`,
    );

    for (const userId of userIds) {
      try {
        await computeUserProfile(userId);
      } catch (err) {
        console.error(
          `[profileCompute] ❌ Failed for user ${userId}:`,
          err.message,
        );
      }
    }

    const elapsed = ((Date.now() - start) / 1000).toFixed(1);
    console.log(
      `[profileCompute] ✅ Batch complete. ${userIds.length} profile(s) processed in ${elapsed}s.`,
    );
  } catch (err) {
    console.error("[profileCompute] ❌ Batch job failed:", err.message);
  }
};

// ─── Scheduler ────────────────────────────────────────────────────────────────
/**
 * Kick off the profile compute job immediately on boot, then re-run
 * every COMPUTE_INTERVAL_MS (30 min).
 *
 * Called once from app.js after syncDatabase().
 */
export const scheduleProfileCompute = () => {
  // Small delay so the DB is fully ready before first run
  setTimeout(() => {
    runProfileComputeJob();
    setInterval(runProfileComputeJob, COMPUTE_INTERVAL_MS);
  }, 10_000); // 10-second boot delay

  console.log(
    `[profileCompute] 🕐 Profile compute scheduler started (every ${COMPUTE_INTERVAL_MS / 60000} min).`,
  );
};
