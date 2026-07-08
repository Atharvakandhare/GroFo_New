import { Op } from "sequelize";
import { UserProfile, OrderItem, Order } from "../models/index.js";
import { Product, Category } from "../../grocery/models/index.js";
import { sequelize } from "../config/database.js";

const DAY_NAMES = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

/**
 * Strategy-based Recommendation Engine.
 */
export const getRecommendations = async (
  userId,
  strategy = "HYBRID",
  limit = 10,
) => {
  try {
    const profile = await UserProfile.findOne({ where: { userId } });

    switch (strategy) {
      case "PERSONALIZED":
        return getPersonalizedRecs(profile, limit);
      case "TRENDING":
        return getTrendingRecs(limit);
      case "HYBRID":
      default:
        return getHybridRecs(profile, limit);
    }
  } catch (err) {
    console.error("[getRecommendations]", err);
    return [];
  }
};

/**
 * Trending: Most purchased products in last 7 days.
 */
async function getTrendingRecs(limit) {
  const last7Days = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const topItems = await OrderItem.findAll({
    attributes: [
      "product_id",
      [sequelize.fn("SUM", sequelize.col("quantity")), "totalQty"],
    ],
    include: [
      {
        model: Order,
        as: "order",
        where: { status: "DELIVERED", createdAt: { [Op.gte]: last7Days } },
        attributes: [],
      },
    ],
    group: ["product_id"],
    order: [[sequelize.literal('"totalQty"'), "DESC"]],
    limit: limit * 2, // fetch extra to filter availability
    raw: true,
  });

  const productIds = topItems.map((i) => i.productId);
  return Product.findAll({
    where: { id: productIds, isAvailable: true },
    limit,
  });
}

/**
 * Personalized: High affinity products + preferred categories.
 */
async function getPersonalizedRecs(profile, limit) {
  if (!profile) return getTrendingRecs(limit);

  const { productAffinity = {}, categoryFrequency = {} } = profile;

  // 1. Top categories
  const topCategories = Object.entries(categoryFrequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name]) => name);

  // 2. Query products in top categories or high affinity
  const affinityIds = Object.entries(productAffinity)
    .filter(([_, score]) => score > 0.5)
    .map(([id]) => id);

  return Product.findAll({
    where: {
      [Op.or]: [
        { id: affinityIds },
        {
          "$category.name$": {
            [Op.iLike]: { [Op.any]: topCategories.map((c) => `%${c}%`) },
          },
        },
      ],
      isAvailable: true,
    },
    include: [{ model: Category, as: "category" }],
    limit,
    order: [["ratingCount", "DESC"]],
  });
}

/**
 * Hybrid: Mix of personalized, trending, and co-occurrence.
 */
async function getHybridRecs(profile, limit) {
  const trending = await getTrendingRecs(Math.ceil(limit / 2));
  if (!profile) return trending;

  const personalized = await getPersonalizedRecs(Math.ceil(limit / 2), profile);

  // Deduplicate
  const seenIds = new Set(personalized.map((p) => p.id));
  const hybrid = [...personalized];

  trending.forEach((p) => {
    if (!seenIds.has(p.id) && hybrid.length < limit) {
      hybrid.push(p);
      seenIds.add(p.id);
    }
  });

  return hybrid;
}
/**
 * Dynamic Dashboard Layout.
 * Returns an ordered array of section keys.
 */
export const getDashboardLayout = async (userId) => {
  const defaultLayout = [
    "HERO_SLIDER",
    "CATEGORIES",
    "TRENDING_NOW",
    "PERSONALIZED",
    "OFFERS",
    "NEW_ARRIVALS",
  ];

  try {
    const profile = await UserProfile.findOne({ where: { userId } });
    if (!profile) return defaultLayout;

    const { shoppingStyle } = profile;

    // Customize based on segment
    if (shoppingStyle === "BULK_BUYER") {
      return [
        "HERO_SLIDER",
        "QUICK_REORDER",
        "CATEGORIES",
        "BULK_DEALS",
        "OFFERS",
        "NEW_ARRIVALS",
      ];
    }

    if (shoppingStyle === "BARGAIN_HUNTER") {
      return [
        "HERO_SLIDER",
        "OFFERS",
        "CATEGORIES",
        "TRENDING_NOW",
        "PERSONALIZED",
        "NEW_ARRIVALS",
      ];
    }

    return defaultLayout;
  } catch (err) {
    return defaultLayout;
  }
};
