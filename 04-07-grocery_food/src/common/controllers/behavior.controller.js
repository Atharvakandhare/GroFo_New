import { trackEvent, EVENTS } from "../services/behaviorTracking.service.js";
import {
  computeUserProfile,
  runProfileComputeJob,
} from "../services/profileCompute.service.js";
import {
  getRecommendations,
  getDashboardLayout,
} from "../services/recommendation.service.js";
import { UserProfile, CartItem, Cart } from "../../common/models/index.js";
import { Product } from "../../grocery/models/index.js";

// ─── POST /api/behavior/track ─────────────────────────────────────────────────
/**
 * Explicit event tracking endpoint for frontend-only events that can't be
 * captured passively (e.g., SCROLL_PAST, DASHBOARD_OPEN, timeSpentMs).
 *
 * Body: { eventType, productId?, category?, metadata? }
 */
export const trackUserEvent = async (req, res) => {
  try {
    const { eventType, productId, category, metadata = {} } = req.body;

    if (!eventType) {
      return res
        .status(400)
        .json({ success: false, message: "`eventType` is required." });
    }

    const validEvents = Object.values(EVENTS);
    if (!validEvents.includes(eventType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid eventType. Must be one of: ${validEvents.join(", ")}.`,
      });
    }

    // Fire-and-forget — don't await so the response is instant
    trackEvent(
      req.user.id,
      eventType,
      { productId, category, ...metadata },
      req,
    );

    return res.status(201).json({ success: true, message: "Event tracked." });
  } catch (err) {
    console.error("[trackUserEvent]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to track event.",
      error: err.message,
    });
  }
};

// ─── GET /api/behavior/recommendations ───────────────────────────────────────
/**
 * Returns up to 8 personalized product recommendations for the authenticated user.
 * Uses the user's last cart for co-purchase context.
 */
export const getPersonalizedRecommendations = async (req, res) => {
  try {
    const userId = req.user.id;

    // Gather last cart product names for co-purchase context
    const cart = await Cart.findOne({
      where: { userId },
      include: [
        {
          model: CartItem,
          as: "items",
          include: [
            { model: Product, as: "product", attributes: ["id", "name"] },
          ],
        },
      ],
    });

    const lastCartProductNames =
      cart?.items?.map((i) => i.product?.name).filter(Boolean) || [];

    const recommendations = await getRecommendations(
      userId,
      lastCartProductNames,
    );

    return res.status(200).json({
      success: true,
      count: recommendations.length,
      recommendations,
    });
  } catch (err) {
    console.error("[getPersonalizedRecommendations]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to get recommendations.",
      error: err.message,
    });
  }
};

// ─── GET /api/behavior/dashboard-layout ──────────────────────────────────────
/**
 * Returns an ordered array of dashboard section keys based on the user's
 * shopping patterns.
 *
 * Example response:
 *   { layout: ['quick_reorder', 'top_categories', 'offers', 'new_arrivals'] }
 */
export const getDashboardLayoutForUser = async (req, res) => {
  try {
    const layout = await getDashboardLayout(req.user.id);

    return res.status(200).json({ success: true, layout });
  } catch (err) {
    console.error("[getDashboardLayoutForUser]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to compute dashboard layout.",
      error: err.message,
    });
  }
};

// ─── GET /api/behavior/profile ────────────────────────────────────────────────
/**
 * Returns the raw computed behavior profile for the authenticated user.
 * Returns null profile fields if no profile has been computed yet.
 */
export const getUserBehaviorProfile = async (req, res) => {
  try {
    const profile = await UserProfile.findOne({
      where: { userId: req.user.id },
    });

    if (!profile) {
      return res.status(200).json({
        success: true,
        message:
          "No profile computed yet. Interact with products to build your profile.",
        profile: null,
      });
    }

    return res.status(200).json({ success: true, profile });
  } catch (err) {
    console.error("[getUserBehaviorProfile]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch profile.",
      error: err.message,
    });
  }
};

// ─── POST /api/behavior/admin/recompute ───────────────────────────────────────
/**
 * Admin-only: manually trigger a full profile recompute outside the 30-min window.
 * Useful for testing or after bulk data imports.
 */
export const adminRecomputeProfiles = async (req, res) => {
  try {
    if (req.user.role !== "ADMIN") {
      return res
        .status(403)
        .json({ success: false, message: "Admin access required." });
    }

    // Run in background — don't block the response
    runProfileComputeJob().catch((err) =>
      console.error(
        "[adminRecomputeProfiles] Background job error:",
        err.message,
      ),
    );

    return res.status(202).json({
      success: true,
      message: "Profile recompute job started in background.",
    });
  } catch (err) {
    console.error("[adminRecomputeProfiles]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to trigger recompute.",
      error: err.message,
    });
  }
};

// ─── POST /api/behavior/admin/recompute/:userId ────────────────────────────────
/**
 * Admin-only: recompute the profile for a single user.
 */
export const adminRecomputeUser = async (req, res) => {
  try {
    if (req.user.role !== "ADMIN") {
      return res
        .status(403)
        .json({ success: false, message: "Admin access required." });
    }

    const { userId } = req.params;

    await computeUserProfile(userId);

    return res.status(200).json({
      success: true,
      message: `Profile recomputed for user ${userId}.`,
    });
  } catch (err) {
    console.error("[adminRecomputeUser]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to recompute user profile.",
      error: err.message,
    });
  }
};
