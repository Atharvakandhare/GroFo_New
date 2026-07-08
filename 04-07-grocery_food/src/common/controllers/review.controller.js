import { sequelize } from "../config/database.js";
import { Review, User, Order } from "../models/index.js";

import { Product, Store } from "../../grocery/models/index.js";
import { Restaurant } from "../../restaurants/models/index.js";
import { Op } from "sequelize";

// 1. Add Review
export const addReview = async (req, res) => {
  try {
    let {
      productId,
      storeId,
      restaurantId,
      orderId,
      rating,
      comment,
      driverRating,
      driverComment,
    } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res
        .status(400)
        .json({ success: false, message: "Rating must be between 1 and 5." });
    }
    if (!productId && !storeId && !restaurantId && !orderId) {
      return res.status(400).json({
        success: false,
        message:
          "At least one target (productId, storeId, restaurantId, or orderId) is required.",
      });
    }

    // Auto-resolve restaurantId/storeId from order if missing
    if (orderId && !restaurantId && !storeId) {
      const order = await Order.findByPk(orderId);
      if (order) {
        restaurantId = order.restaurantId;
        storeId = order.storeId;
      }
    }

    // Prevent duplicate reviews for the same target from same user
    const existing = await Review.findOne({
      where: {
        userId: req.user.id,
        ...(orderId
          ? { orderId }
          : {
              ...(productId ? { productId } : {}),
              ...(storeId && !productId ? { storeId } : {}),
              ...(restaurantId && !productId && !storeId
                ? { restaurantId }
                : {}),
            }),
      },
    });
    if (existing) {
      return res
        .status(409)
        .json({ success: false, message: "You have already reviewed this." });
    }

    const review = await Review.create({
      userId: req.user.id,
      productId: productId || null,
      storeId: storeId || null,
      restaurantId: restaurantId || null,
      orderId: orderId || null,
      rating,
      comment,
      driverRating: driverRating || 0,
      driverComment: driverComment || null,
    });

    // Update aggregate ratings
    if (productId) {
      const product = await Product.findByPk(productId);
      if (product) {
        const newCount = product.ratingCount + 1;
        const newTotal =
          (product.totalRating * product.ratingCount + rating) / newCount;
        await product.update({
          ratingCount: newCount,
          totalRating: parseFloat(newTotal.toFixed(2)),
        });
      }
    }
    if (storeId) {
      const store = await Store.findByPk(storeId);
      if (store) {
        const newCount = store.ratingCount + 1;
        const newTotal =
          (store.totalRating * store.ratingCount + rating) / newCount;
        await store.update({
          ratingCount: newCount,
          totalRating: parseFloat(newTotal.toFixed(2)),
        });
      }
    }
    if (restaurantId) {
      const restaurant = await Restaurant.findByPk(restaurantId);
      if (restaurant) {
        const newCount = (restaurant.ratingCount || 0) + 1;
        const newRating =
          (parseFloat(restaurant.rating || 0) * (restaurant.ratingCount || 0) +
            rating) /
          newCount;
        await restaurant.update({
          ratingCount: newCount,
          rating: parseFloat(newRating.toFixed(2)),
        });
      }
    }

    return res
      .status(201)
      .json({ success: true, message: "Review added.", review });
  } catch (err) {
    console.error("[addReview]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to add review.",
      error: err.message,
    });
  }
};

// 2. Get Product Reviews
export const getProductReviews = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { rows: reviews, count } = await Review.findAndCountAll({
      where: { productId: req.params.productId },
      include: [{ model: User, as: "reviewer", attributes: ["id", "name"] }],
      limit: parseInt(limit),
      offset,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({ success: true, total: count, reviews });
  } catch (err) {
    console.error("[getProductReviews]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// 3. Get Store Reviews
export const getStoreReviews = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { rows: reviews, count } = await Review.findAndCountAll({
      where: { storeId: req.params.storeId, productId: null },
      include: [{ model: User, as: "reviewer", attributes: ["id", "name"] }],
      limit: parseInt(limit),
      offset,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({ success: true, total: count, reviews });
  } catch (err) {
    console.error("[getStoreReviews]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// 4. Get Restaurant Reviews
export const getRestaurantReviews = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const reviews = await Review.findAll({
      where: { restaurantId: req.params.restaurantId },
      include: [
        { model: User, as: "reviewer", attributes: ["id", "name"] },
        { model: User, as: "user", attributes: ["id", "name"] },
        { model: Order, as: "order", attributes: ["id", "orderNumber"] },
      ],
      limit: parseInt(limit),
      offset,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json(reviews);
  } catch (err) {
    console.error("[getRestaurantReviews]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// 5. Reply to Review
export const replyToReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { reply, restaurantId } = req.body;

    if (!reply)
      return res
        .status(400)
        .json({ success: false, message: "Reply content is required." });

    const review = await Review.findByPk(id);
    if (!review)
      return res
        .status(404)
        .json({ success: false, message: "Review not found." });

    // Basic ownership check
    if (review.restaurantId !== restaurantId) {
      return res.status(403).json({
        success: false,
        message: "You can only reply to reviews for your own restaurant.",
      });
    }

    await review.update({
      reply,
      restaurantReply: reply,
      restaurantRepliedAt: new Date(),
    });
    return res
      .status(200)
      .json({ success: true, message: "Reply added successfully.", review });
  } catch (err) {
    console.error("[replyToReview]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to add reply.",
      error: err.message,
    });
  }
};

// 6. Delete Review (own)
export const deleteReview = async (req, res) => {
  try {
    const review = await Review.findOne({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!review)
      return res
        .status(404)
        .json({ success: false, message: "Review not found." });
    await review.destroy();
    return res.status(200).json({ success: true, message: "Review deleted." });
  } catch (err) {
    console.error("[deleteReview]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};
