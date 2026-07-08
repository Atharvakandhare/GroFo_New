import { Review, Product, Store, Order, User } from '../models/index.model.js';
import { Op } from 'sequelize';

// ─── Add Review ───────────────────────────────────────────────────────────────
export const addReview = async (req, res) => {
  try {
    const { productId, storeId, orderId, rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
    }
    if (!productId && !storeId) {
      return res.status(400).json({ success: false, message: 'Either productId or storeId is required.' });
    }

    // Prevent duplicate reviews for the same product/store from same user
    const existing = await Review.findOne({
      where: {
        userId: req.user.id,
        ...(productId ? { productId } : {}),
        ...(storeId && !productId ? { storeId } : {}),
      },
    });
    if (existing) {
      return res.status(409).json({ success: false, message: 'You have already reviewed this.' });
    }

    const review = await Review.create({
      userId: req.user.id,
      productId: productId || null,
      storeId: storeId || null,
      orderId: orderId || null,
      rating,
      comment,
    });

    // Update product/store aggregate rating
    if (productId) {
      const product = await Product.findByPk(productId);
      if (product) {
        const newCount = product.ratingCount + 1;
        const newTotal = (product.totalRating * product.ratingCount + rating) / newCount;
        await product.update({ ratingCount: newCount, totalRating: parseFloat(newTotal.toFixed(2)) });
      }
    }
    if (storeId) {
      const store = await Store.findByPk(storeId);
      if (store) {
        const newCount = store.ratingCount + 1;
        const newTotal = (store.totalRating * store.ratingCount + rating) / newCount;
        await store.update({ ratingCount: newCount, totalRating: parseFloat(newTotal.toFixed(2)) });
      }
    }

    return res.status(201).json({ success: true, message: 'Review added.', review });
  } catch (err) {
    console.error('[addReview]', err);
    return res.status(500).json({ success: false, message: 'Failed to add review.', error: err.message });
  }
};

// ─── Get Product Reviews ──────────────────────────────────────────────────────
export const getProductReviews = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { rows: reviews, count } = await Review.findAndCountAll({
      where: { productId: req.params.productId },
      include: [{ model: User, as: 'reviewer', attributes: ['id', 'name'] }],
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'DESC']],
    });

    return res.status(200).json({ success: true, total: count, reviews });
  } catch (err) {
    console.error('[getProductReviews]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};

// ─── Get Store Reviews ────────────────────────────────────────────────────────
export const getStoreReviews = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { rows: reviews, count } = await Review.findAndCountAll({
      where: { storeId: req.params.storeId, productId: null },
      include: [{ model: User, as: 'reviewer', attributes: ['id', 'name'] }],
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'DESC']],
    });

    return res.status(200).json({ success: true, total: count, reviews });
  } catch (err) {
    console.error('[getStoreReviews]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};

// ─── Delete Review (own) ──────────────────────────────────────────────────────
export const deleteReview = async (req, res) => {
  try {
    const review = await Review.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });
    await review.destroy();
    return res.status(200).json({ success: true, message: 'Review deleted.' });
  } catch (err) {
    console.error('[deleteReview]', err);
    return res.status(500).json({ success: false, message: 'Failed.', error: err.message });
  }
};
