import { UserEvent } from '../../models/index.model.js';

// ─── Event type constants ─────────────────────────────────────────────────────
export const EVENTS = {
  VIEW_PRODUCT:     'VIEW_PRODUCT',
  ADD_TO_CART:      'ADD_TO_CART',
  REMOVE_FROM_CART: 'REMOVE_FROM_CART',
  PURCHASE:         'PURCHASE',
  SEARCH:           'SEARCH',
  SCROLL_PAST:      'SCROLL_PAST',
  DASHBOARD_OPEN:   'DASHBOARD_OPEN',
};

/**
 * Extract or derive a session identifier from an Express request.
 * Falls back to a timestamp-based pseudo-ID if nothing is available.
 */
export const getSessionId = (req) => {
  return (
    req?.headers?.['x-session-id'] ||
    req?.cookies?.sessionId ||
    `sess_${Date.now()}`
  );
};

/**
 * Persist a single behavioral event row.
 *
 * Designed to be fire-and-forget from controllers — all errors are
 * swallowed so a tracking failure never breaks an API response.
 *
 * @param {string}  userId    - User UUID
 * @param {string}  eventType - One of EVENTS.*
 * @param {object}  metadata  - Free-form payload (productId, price, etc.)
 * @param {object}  [req]     - Express request (used for sessionId extraction)
 */
export const trackEvent = async (userId, eventType, metadata = {}, req = null) => {
  try {
    const { productId, category, ...rest } = metadata;

    await UserEvent.create({
      userId,
      eventType,
      productId: productId ? String(productId) : null,
      category: category || null,
      metadata: {
        sessionId: getSessionId(req),
        ...rest,
        trackedAt: Date.now(),
      },
    });
  } catch (err) {
    // Non-blocking: log but don't throw
    console.error('[trackEvent] Failed to persist event:', err.message);
  }
};
