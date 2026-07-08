/**
 * moderation.service.js
 * ─────────────────────
 * Admin moderation tools for: reviews, users, products, restaurants.
 * All actions are logged to moderation_logs (append-only audit trail).
 */

import { Review, User } from "../../common/models/index.js";
import { ModerationLog } from "../models/index.js";

// ── Review Moderation ─────────────────────────────────────────────────────────

/**
 * Add isApproved / isHidden fields to reviews for moderation support.
 * (Reviews need isApproved and isHidden flags — see note in product model update.)
 */

/**
 * Approve or reject a review.
 *
 * @param {string} reviewId
 * @param {"APPROVED"|"REJECTED"|"FLAGGED"} action
 * @param {string} moderatorId
 * @param {string|null} reason
 */
export async function moderateReview(reviewId, action, moderatorId, reason = null) {
  const review = await Review.findByPk(reviewId);
  if (!review) throw Object.assign(new Error("Review not found."), { status: 404 });

  const updates = {};
  if (action === "APPROVED") {
    updates.isApproved = true;
    updates.isHidden = false;
    updates.moderationReason = null;
  } else if (action === "REJECTED" || action === "FLAGGED") {
    updates.isApproved = false;
    updates.isHidden = true;
    updates.moderationReason = reason;
  }

  await review.update(updates);

  await ModerationLog.create({
    moderatorId,
    targetType: "REVIEW",
    targetId: reviewId,
    action,
    reason,
    metadata: { ...updates },
  });

  return review;
}

/**
 * Get all reviews pending moderation.
 * @param {{ page, limit }} options
 */
export async function getReviewModerationQueue({ page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;

  // Reviews where isApproved is null (not yet moderated)
  return Review.findAndCountAll({
    where: { isApproved: null },
    order: [["createdAt", "ASC"]],
    limit,
    offset,
  });
}

// ── User Moderation ───────────────────────────────────────────────────────────

/**
 * Issue a formal warning to a user.
 *
 * @param {string} userId
 * @param {string} moderatorId
 * @param {string} reason
 */
export async function warnUser(userId, moderatorId, reason) {
  const user = await User.findByPk(userId);
  if (!user) throw Object.assign(new Error("User not found."), { status: 404 });

  await ModerationLog.create({
    moderatorId,
    targetType: "USER",
    targetId: userId,
    action: "WARNED",
    reason,
    metadata: { warningCount: 1 }, // Extend to count from DB in production
  });

  // TODO: Send email/SMS notification to user about warning
  return { userId, warned: true };
}

/**
 * Suspend a user's account.
 *
 * @param {string} userId
 * @param {string} moderatorId
 * @param {string} reason
 * @param {Date|null} suspendedUntil - null means indefinite
 */
export async function suspendUser(userId, moderatorId, reason, suspendedUntil = null) {
  const user = await User.findByPk(userId);
  if (!user) throw Object.assign(new Error("User not found."), { status: 404 });

  await user.update({ isActive: false });

  await ModerationLog.create({
    moderatorId,
    targetType: "USER",
    targetId: userId,
    action: "SUSPENDED",
    reason,
    metadata: {
      suspendedUntil: suspendedUntil?.toISOString() || "indefinite",
    },
  });

  return { userId, suspended: true, suspendedUntil };
}

/**
 * Reinstate a suspended user.
 *
 * @param {string} userId
 * @param {string} moderatorId
 * @param {string} reason
 */
export async function reinstateUser(userId, moderatorId, reason) {
  const user = await User.findByPk(userId);
  if (!user) throw Object.assign(new Error("User not found."), { status: 404 });

  await user.update({ isActive: true });

  await ModerationLog.create({
    moderatorId,
    targetType: "USER",
    targetId: userId,
    action: "REINSTATED",
    reason,
  });

  return { userId, reinstated: true };
}

/**
 * Permanently ban a user.
 *
 * @param {string} userId
 * @param {string} moderatorId
 * @param {string} reason
 */
export async function banUser(userId, moderatorId, reason) {
  const user = await User.findByPk(userId);
  if (!user) throw Object.assign(new Error("User not found."), { status: 404 });

  await user.update({ isActive: false, isVerified: false });

  await ModerationLog.create({
    moderatorId,
    targetType: "USER",
    targetId: userId,
    action: "BANNED",
    reason,
    metadata: { permanent: true },
  });

  return { userId, banned: true };
}

// ── Moderation Logs ───────────────────────────────────────────────────────────

/**
 * Fetch moderation logs with filtering.
 */
export async function getModerationLogs({
  page = 1,
  limit = 50,
  targetType,
  targetId,
  moderatorId,
  action,
} = {}) {
  const where = {};
  if (targetType) where.targetType = targetType;
  if (targetId) where.targetId = targetId;
  if (moderatorId) where.moderatorId = moderatorId;
  if (action) where.action = action;

  const offset = (page - 1) * limit;
  return ModerationLog.findAndCountAll({
    where,
    include: [{ model: User, as: "moderator", attributes: ["id", "name", "role"] }],
    order: [["createdAt", "DESC"]],
    limit,
    offset,
  });
}
