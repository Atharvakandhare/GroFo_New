import { sequelize } from "../../../config/database.js";
import { Op } from "sequelize";
import { Restaurant } from "../../../models/index.model.js";
import Store from "../../../common/grocery/models/store.model.js";

/**
 * Restaurant Analytics Controller
 * Provides comprehensive analytics for restaurant owners including:
 * - Order history & counts by status
 * - Revenue / income breakdown
 * - Rating summaries
 * - Sales trend by day / week / month
 * - Top-selling dishes
 */

const getDateRange = (period) => {
  const now = new Date();
  let startDate;
  switch (period) {
    case "7d":
      startDate = new Date(now - 7 * 24 * 60 * 60 * 1000);
      break;
    case "30d":
      startDate = new Date(now - 30 * 24 * 60 * 60 * 1000);
      break;
    case "90d":
      startDate = new Date(now - 90 * 24 * 60 * 60 * 1000);
      break;
    case "1y":
      startDate = new Date(now - 365 * 24 * 60 * 60 * 1000);
      break;
    default:
      startDate = new Date(now - 30 * 24 * 60 * 60 * 1000);
  }
  return { startDate, endDate: now };
};

export const getAnalytics = async (req, res, next) => {
  try {
    const ownerId = req.user.id;
    const { period = "30d" } = req.query;
    const reqRestaurantId = req.query.restaurantId;
    const { startDate, endDate } = getDateRange(period);

    // 1. Resolve Restaurant/Store identities
    let restaurant, store;

    if (reqRestaurantId) {
      restaurant = await Restaurant.findOne({
        where: { id: reqRestaurantId, ownerId },
      });
      // If specific restaurant requested, we still might want store info for legacy orders
      store = await Store.findOne({ where: { ownerId } });
    } else {
      // Default to primary restaurant
      restaurant = await Restaurant.findOne({
        where: { ownerId },
        order: [
          [
            sequelize.literal("CASE WHEN status = 'ACTIVE' THEN 0 ELSE 1 END"),
            "ASC",
          ],
          ["updatedAt", "DESC"],
        ],
      });
      store = await Store.findOne({ where: { ownerId } });
    }

    const restaurantId = restaurant?.id;
    const storeId = store?.id;

    if (!restaurantId && !storeId) {
      return res
        .status(404)
        .json({
          success: false,
          message: "No restaurant or store found for this owner.",
        });
    }

    // Build identity filter (checks both columns to handle migrations/legacy data)
    let idFilter = "";
    const replacements = { startDate, endDate, restaurantId, storeId };

    if (restaurantId && storeId) {
      idFilter = '("restaurantId" = :restaurantId OR "storeId" = :storeId)';
    } else if (restaurantId) {
      idFilter = '"restaurantId" = :restaurantId';
    } else {
      idFilter = '"storeId" = :storeId';
    }

    // Helper to run query and return first row or defaults
    const queryFirst = async (sql, repls, defaults = {}) => {
      const results = await sequelize.query(sql, {
        replacements: { ...replacements, ...repls },
        type: sequelize.QueryTypes.SELECT,
      });
      return results[0] || defaults;
    };

    // ── 1. All-time Order Summary ─────────────────────────────────────────────
    const orderSummary = await queryFirst(
      `
            SELECT
                COUNT(*)                                                                 AS "totalOrders",
                COUNT(CASE WHEN status = 'DELIVERED' THEN 1 END)                         AS "deliveredOrders",
                COUNT(CASE WHEN status = 'CANCELLED' THEN 1 END)                         AS "cancelledOrders",
                COUNT(CASE WHEN status = 'REJECTED'  THEN 1 END)                         AS "rejectedOrders",
                COUNT(CASE WHEN status NOT IN ('DELIVERED','CANCELLED','REJECTED') THEN 1 END) AS "activeOrders",
                COALESCE(SUM(CASE WHEN status = 'DELIVERED' THEN "totalAmount" ELSE 0 END), 0) AS "totalRevenue",
                COALESCE(SUM(CASE WHEN status = 'DELIVERED' THEN "subtotal"     ELSE 0 END), 0) AS "totalItemRevenue",
                COALESCE(SUM(CASE WHEN status = 'DELIVERED' THEN "deliveryFee" ELSE 0 END), 0) AS "totalDeliveryRevenue",
                COALESCE(SUM(CASE WHEN status = 'DELIVERED' THEN "discount"     ELSE 0 END), 0) AS "totalDiscounts",
                COALESCE(AVG(CASE WHEN status = 'DELIVERED' THEN "totalAmount" END), 0)   AS "avgOrderValue"
            FROM orders
            WHERE ${idFilter}
        `,
      {},
      {
        totalOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        rejectedOrders: 0,
        activeOrders: 0,
        totalRevenue: 0,
        avgOrderValue: 0,
        totalDiscounts: 0,
      },
    );

    // ── 2. Period-specific Summary ────────────────────────────────────────────
    const periodSummary = await queryFirst(
      `
            SELECT
                COUNT(*)                                                                  AS "periodOrders",
                COUNT(CASE WHEN status = 'DELIVERED' THEN 1 END)                         AS "periodDelivered",
                COUNT(CASE WHEN status = 'CANCELLED' THEN 1 END)                         AS "periodCancelled",
                COALESCE(SUM(CASE WHEN status = 'DELIVERED' THEN "totalAmount" ELSE 0 END), 0) AS "periodRevenue",
                COALESCE(SUM(CASE WHEN status = 'DELIVERED' THEN "discount"     ELSE 0 END), 0) AS "periodDiscounts",
                COALESCE(AVG(CASE WHEN status = 'DELIVERED' THEN "totalAmount" END), 0)        AS "periodAvgOrderValue"
            FROM orders
            WHERE ${idFilter}
              AND "createdAt" BETWEEN :startDate AND :endDate
        `,
      {},
      {
        periodOrders: 0,
        periodDelivered: 0,
        periodCancelled: 0,
        periodRevenue: 0,
        periodDiscounts: 0,
        periodAvgOrderValue: 0,
      },
    );

    // ── 3. Daily Sales Trend ──────────────────────────────────────────────────
    const salesTrend = await sequelize.query(
      `
            SELECT
                DATE("createdAt") AS date,
                COUNT(*)         AS "ordersCount",
                COALESCE(SUM(CASE WHEN status = 'DELIVERED' THEN "totalAmount" ELSE 0 END), 0) AS revenue
            FROM orders
            WHERE ${idFilter}
              AND "createdAt" BETWEEN :startDate AND :endDate
            GROUP BY DATE("createdAt")
            ORDER BY DATE("createdAt") ASC
        `,
      {
        replacements,
        type: sequelize.QueryTypes.SELECT,
      },
    );

    // ── 4. Order Status Distribution ──────────────────────────────────────────
    const statusDistribution = await sequelize.query(
      `
            SELECT status, COUNT(*) AS count
            FROM orders
            WHERE ${idFilter}
              AND "createdAt" BETWEEN :startDate AND :endDate
            GROUP BY status
            ORDER BY count DESC
        `,
      {
        replacements,
        type: sequelize.QueryTypes.SELECT,
      },
    );

    // ── 5. Top Selling Dishes ─────────────────────────────────────────────────
    const topDishes = await sequelize.query(
      `
            SELECT
                oi."productName"                AS "dishName",
                oi."dishId"                     AS "dishId",
                SUM(oi.quantity)                AS "totalQuantity",
                SUM(oi.total)                   AS "totalRevenue",
                COUNT(DISTINCT oi."orderId")     AS "orderCount"
            FROM order_items oi
            INNER JOIN orders o ON o.id = oi."orderId"
            WHERE (${idFilter.replace(/"restaurantId"/g, 'o."restaurantId"').replace(/"storeId"/g, 'o."storeId"')})
              AND o.status = 'DELIVERED'
              AND o."createdAt" BETWEEN :startDate AND :endDate
            GROUP BY oi."productName", oi."dishId"
            ORDER BY "totalQuantity" DESC
            LIMIT 10
        `,
      {
        replacements,
        type: sequelize.QueryTypes.SELECT,
      },
    );

    // ── 6. Recent Orders (last 20) ────────────────────────────────────────────
    const recentOrders = await sequelize.query(
      `
            SELECT
                o.id,
                o."orderNumber"                   AS "orderNumber",
                o.status,
                o."totalAmount"                   AS "grandTotal",
                o.subtotal                       AS "itemTotal",
                o.discount                       AS "discountAmount",
                o."paymentMethod"                 AS "paymentMethod",
                o."paymentStatus"                 AS "paymentStatus",
                o."createdAt"                     AS "createdAt",
                o."createdAt"                     AS "placedAt",
                u.name                           AS "customerName",
                u.phone                          AS "customerPhone"
            FROM orders o
            LEFT JOIN users u ON o."customerId" = u.id
            WHERE ${idFilter.replace(/"restaurantId"/g, 'o."restaurantId"').replace(/"storeId"/g, 'o."storeId"')}
            ORDER BY o."createdAt" DESC
            LIMIT 20
        `,
      {
        replacements,
        type: sequelize.QueryTypes.SELECT,
      },
    );

    // ── 6.1. Cancelled Orders (last 20) ─────────────────────────────────────────
    const cancelledOrdersList = await sequelize.query(
      `
            SELECT
                o.id,
                o."orderNumber"                   AS "orderNumber",
                o.status,
                o."totalAmount"                   AS "grandTotal",
                o.subtotal                       AS "itemTotal",
                o.discount                       AS "discountAmount",
                o."paymentMethod"                 AS "paymentMethod",
                o."paymentStatus"                 AS "paymentStatus",
                o."createdAt"                     AS "createdAt",
                o."createdAt"                     AS "placedAt",
                u.name                           AS "customerName",
                u.phone                          AS "customerPhone",
                o."cancellationReason"            AS "cancellationReason"
            FROM orders o
            LEFT JOIN users u ON o."customerId" = u.id
            WHERE ${idFilter.replace(/"restaurantId"/g, 'o."restaurantId"').replace(/"storeId"/g, 'o."storeId"')}
              AND o.status = 'CANCELLED'
            ORDER BY o."createdAt" DESC
            LIMIT 20
        `,
      {
        replacements,
        type: sequelize.QueryTypes.SELECT,
      },
    );

    // ── 7. Payment Method Breakdown ───────────────────────────────────────────
    const paymentBreakdown = await sequelize.query(
      `
            SELECT
                "paymentMethod"                  AS "paymentMethod",
                COUNT(*)                        AS count,
                COALESCE(SUM(CASE WHEN status = 'DELIVERED' THEN "totalAmount" ELSE 0 END), 0) AS revenue
            FROM orders
            WHERE ${idFilter}
              AND "createdAt" BETWEEN :startDate AND :endDate
            GROUP BY "paymentMethod"
        `,
      {
        replacements,
        type: sequelize.QueryTypes.SELECT,
      },
    );

    // ── 8. Rating Summary ─────────────────────────────────────────────────────
    const ratingsResult = await queryFirst(
      `
            SELECT 
                COUNT(*) as "count", 
                COALESCE(AVG(rating), 0) as "avg" 
            FROM reviews 
            WHERE ${idFilter}
        `,
      {},
      { count: 0, avg: 0 },
    );

    const ratingsSummary = {
      avgRating: parseFloat(ratingsResult.avg) || 0,
      ratingCount: parseInt(ratingsResult.count) || 0,
      totalOrdersCount: restaurant?.totalOrdersCount || 0,
    };

    // ── 8.1. Reviews Trend ────────────────────────────────────────────────────
    const reviewsTrend = await sequelize.query(
      `
            SELECT
                DATE("createdAt") AS date,
                COUNT(*)         AS "reviewCount",
                COALESCE(AVG(rating), 0) AS "avgRating"
            FROM reviews
            WHERE ${idFilter}
              AND "createdAt" BETWEEN :startDate AND :endDate
            GROUP BY DATE("createdAt")
            ORDER BY DATE("createdAt") ASC
        `,
      {
        replacements,
        type: sequelize.QueryTypes.SELECT,
      },
    );

    // ── 9. Hourly Order Distribution ──────────────────────────────────────────
    const hourlyDistribution = await sequelize.query(
      `
            SELECT
                EXTRACT(HOUR FROM "createdAt")  AS hour,
                COUNT(*)                       AS "ordersCount"
            FROM orders
            WHERE ${idFilter}
              AND "createdAt" BETWEEN :startDate AND :endDate
            GROUP BY EXTRACT(HOUR FROM "createdAt")
            ORDER BY hour ASC
        `,
      {
        replacements,
        type: sequelize.QueryTypes.SELECT,
      },
    );

    // ── 10. Uptime Calculation ────────────────────────────────────────────────
    const now = new Date();
    const createdDate = new Date(
      restaurant?.createdAt || store?.createdAt || now,
    );
    const platformAgeDays = Math.max(
      1,
      Math.ceil((now - createdDate) / (1000 * 60 * 60 * 24)),
    );

    // Calculate daily open hours from openTime/closeTime (e.g. "09:00" to "23:00")
    const parseTime = (t) => {
      if (!t) return 0;
      const [h, m] = t.split(":").map(Number);
      return h + m / 60;
    };
    const openH = parseTime(restaurant?.openTime || "09:00");
    const closeH = parseTime(restaurant?.closeTime || "23:00");
    const dailyHours = Math.max(0, closeH - openH);

    const totalPotentialHours = platformAgeDays * dailyHours;
    // Operational uptime is a mix of being "on platform" and "successfully fulfilling"
    const operationalUptimePct =
      orderSummary.totalOrders > 0
        ? (
            (orderSummary.deliveredOrders / orderSummary.totalOrders) *
            100
          ).toFixed(1)
        : "100.0";

    const uptimeSummary = {
      platformAgeDays,
      dailyHours: dailyHours.toFixed(1),
      totalPotentialHours: totalPotentialHours.toFixed(0),
      operationalUptimePct,
      joinedDate: createdDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    };

    return res.json({
      success: true,
      period,
      restaurant: {
        id: restaurant?.id || store?.id,
        name: restaurant?.name || store?.name,
        rating:
          parseFloat(restaurant?.rating) || parseFloat(store?.totalRating) || 0,
        ratingCount: restaurant?.ratingCount || store?.ratingCount || 0,
      },
      allTime: orderSummary,
      periodSummary,
      salesTrend,
      statusDistribution,
      topDishes,
      recentOrders,
      cancelledOrdersList,
      paymentBreakdown,
      ratingsSummary,
      reviewsTrend,
      hourlyDistribution,
      uptimeSummary,
    });
  } catch (error) {
    next(error);
  }
};
