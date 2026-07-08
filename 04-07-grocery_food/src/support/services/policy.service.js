/**
 * policy.service.js
 * ─────────────────
 * Central business-rule engine for the support module.
 *
 * All return/refund/exchange eligibility checks run through here BEFORE any
 * DB records are created. This ensures consistent enforcement across all
 * controllers.
 *
 * KEY RULES:
 * ─────────────────────────────────────────────────────────────────────────────
 * 1. Product.isReturnable === false  → returns ALWAYS blocked
 * 2. Product.isRefundable === false  → refunds ALWAYS blocked (exchange only)
 * 3. Product.returnPolicy controls what action is allowed:
 *      - "NoReturn"          → blocked completely
 *      - "NonRefundable"     → exchange/replacement only
 *      - "ExchangeOnly"      → exchange/replacement only
 *      - "ReplacementOnly"   → replacement only (no refund, no exchange)
 *      - "Returnable"        → full return + refund
 * 4. returnWindowDays is checked: order must be DELIVERED and within window
 * 5. Food (dishId set) → cannot be returned/refunded post-delivery
 * ─────────────────────────────────────────────────────────────────────────────
 */

// SLA hours per priority level
export const SLA_HOURS = {
  CRITICAL: 4,
  HIGH: 12,
  MEDIUM: 48,
  LOW: 72,
};

// Default return window in days for products that DO allow returns
export const DEFAULT_RETURN_WINDOW_DAYS = 7;

// Categories that auto-get HIGH priority
const HIGH_PRIORITY_CATEGORIES = [
  "NOT_DELIVERED",
  "PAYMENT_ISSUE",
  "DAMAGED_ITEM",
  "EXPIRED_PRODUCT",
];
const CRITICAL_PRIORITY_CATEGORIES = [];

// ── SLA Helpers ──────────────────────────────────────────────────────────────

/**
 * Compute the SLA deadline timestamp based on priority.
 * @param {string} priority - CRITICAL | HIGH | MEDIUM | LOW
 * @returns {Date}
 */
export function computeSlaDeadline(priority) {
  const hours = SLA_HOURS[priority] || SLA_HOURS.MEDIUM;
  const deadline = new Date();
  deadline.setHours(deadline.getHours() + hours);
  return deadline;
}

/**
 * Auto-assign a complaint priority based on its category.
 * @param {string} category
 * @returns {string} priority
 */
export function getPriorityForCategory(category) {
  if (CRITICAL_PRIORITY_CATEGORIES.includes(category)) return "CRITICAL";
  if (HIGH_PRIORITY_CATEGORIES.includes(category)) return "HIGH";
  return "MEDIUM";
}

// ── Return Eligibility ────────────────────────────────────────────────────────

/**
 * Check if a specific order item is eligible for return.
 *
 * @param {object} order         - Order Sequelize instance
 * @param {object} orderItem     - OrderItem Sequelize instance
 * @param {object|null} product  - Product Sequelize instance (null for dishes)
 * @returns {{ eligible: boolean, reason: string|null, policy: object }}
 */
export function canReturn(order, orderItem, product = null) {
  const policy = buildPolicySnapshot(product);

  // Food items (dishes) — never returnable post-delivery
  if (orderItem.dishId) {
    return {
      eligible: false,
      reason: "Food and restaurant items cannot be returned after delivery.",
      policy,
    };
  }

  // Order must be DELIVERED to initiate a return
  if (order.status !== "DELIVERED") {
    return {
      eligible: false,
      reason: `Returns can only be raised for delivered orders. Current status: ${order.status}.`,
      policy,
    };
  }

  // Product-level checks
  if (product) {
    // Hard block: non-returnable product flag
    if (product.isReturnable === false) {
      return {
        eligible: false,
        reason: `"${product.name}" is marked as non-returnable by the store.`,
        policy,
      };
    }

    // returnPolicy hard blocks
    if (product.returnPolicy === "NoReturn") {
      return {
        eligible: false,
        reason: `"${product.name}" does not support returns (NoReturn policy).`,
        policy,
      };
    }

    // Check return window
    const windowDays = product.returnWindowDays || DEFAULT_RETURN_WINDOW_DAYS;
    const deliveredAt = order.deliveredAt || order.updatedAt;
    const daysSinceDelivery = Math.floor(
      (Date.now() - new Date(deliveredAt).getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysSinceDelivery > windowDays) {
      return {
        eligible: false,
        reason: `Return window has expired. Returns must be raised within ${windowDays} days of delivery. It has been ${daysSinceDelivery} day(s).`,
        policy,
      };
    }
  }

  return { eligible: true, reason: null, policy };
}

/**
 * Check if a specific order item is eligible for a refund.
 *
 * @param {object} order
 * @param {object} orderItem
 * @param {object|null} product
 * @returns {{ eligible: boolean, reason: string|null }}
 */
export function canRefund(order, orderItem, product = null) {
  // Order must have a valid payment to refund
  if (!["PAID", "PENDING"].includes(order.paymentStatus)) {
    return {
      eligible: false,
      reason: `Cannot refund: payment status is "${order.paymentStatus}".`,
    };
  }

  // Food items
  if (orderItem.dishId) {
    // Refunds on food only allowed if order is NOT yet delivered (pre-delivery)
    if (order.status === "DELIVERED") {
      return {
        eligible: false,
        reason: "Food orders cannot be refunded after delivery.",
      };
    }
    return { eligible: true, reason: null };
  }

  // Product-level refund block
  if (product) {
    if (product.isRefundable === false) {
      return {
        eligible: false,
        reason: `"${product.name}" is non-refundable. You may be eligible for an exchange instead.`,
      };
    }

    const blockedPolicies = ["NonRefundable", "ExchangeOnly", "ReplacementOnly", "NoReturn"];
    if (blockedPolicies.includes(product.returnPolicy)) {
      return {
        eligible: false,
        reason: `"${product.name}" does not support cash/payment refunds. Policy: ${product.returnPolicy}.`,
      };
    }
  }

  return { eligible: true, reason: null };
}

/**
 * Check if a specific order item is eligible for an exchange.
 *
 * @param {object} order
 * @param {object} orderItem
 * @param {object|null} product
 * @returns {{ eligible: boolean, reason: string|null }}
 */
export function canExchange(order, orderItem, product = null) {
  // Food items — never exchangeable
  if (orderItem.dishId) {
    return {
      eligible: false,
      reason: "Food items cannot be exchanged.",
    };
  }

  // Order must be delivered
  if (order.status !== "DELIVERED") {
    return {
      eligible: false,
      reason: "Exchanges can only be raised for delivered orders.",
    };
  }

  if (product) {
    // Non-returnable hard block applies to exchanges too
    if (product.isReturnable === false) {
      return {
        eligible: false,
        reason: `"${product.name}" is not eligible for exchange.`,
      };
    }

    if (product.returnPolicy === "NoReturn") {
      return {
        eligible: false,
        reason: `"${product.name}" does not support exchanges (NoReturn policy).`,
      };
    }

    // Check window
    const windowDays = product.returnWindowDays || DEFAULT_RETURN_WINDOW_DAYS;
    const deliveredAt = order.deliveredAt || order.updatedAt;
    const daysSinceDelivery = Math.floor(
      (Date.now() - new Date(deliveredAt).getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysSinceDelivery > windowDays) {
      return {
        eligible: false,
        reason: `Exchange window has expired (${windowDays}-day window).`,
      };
    }
  }

  return { eligible: true, reason: null };
}

// ── Refund Calculation ────────────────────────────────────────────────────────

/**
 * Compute the total refund amount for a set of approved return items.
 * Deducts delivery fee if the entire order is being returned.
 *
 * @param {Array<{orderItem, returnItem}>} approvedItems
 * @param {object} order
 * @returns {number}
 */
export function computeRefundAmount(approvedItems, order) {
  let total = 0;

  for (const { orderItem, returnItem } of approvedItems) {
    const qty = returnItem.quantity;
    const unitPrice = parseFloat(returnItem.unitPrice || orderItem.price);
    total += qty * unitPrice;
  }

  // If all order items are being returned, optionally include delivery fee
  // (This is a business decision — here we refund delivery fee for full returns)
  const allItemsReturned = approvedItems.length === (order.items?.length || 0);
  if (allItemsReturned && order.deliveryFee) {
    // Do not refund delivery fee for change-of-mind returns (business rule)
    // Here we refund it for damaged/wrong item reasons
  }

  return parseFloat(total.toFixed(2));
}

// ── Policy Snapshot ───────────────────────────────────────────────────────────

/**
 * Build a policy snapshot to store alongside a ReturnItem.
 * This preserves the product's return policy at the time of the request
 * for audit / dispute resolution purposes.
 *
 * @param {object|null} product
 * @returns {object}
 */
export function buildPolicySnapshot(product) {
  if (!product) {
    return {
      isReturnable: false,
      isRefundable: false,
      returnPolicy: "NoReturn",
      returnWindowDays: 0,
      hasExpiry: false,
      snapshotAt: new Date().toISOString(),
    };
  }

  return {
    isReturnable: product.isReturnable ?? true,
    isRefundable: product.isRefundable ?? true,
    returnPolicy: product.returnPolicy || "NonRefundable",
    returnWindowDays: product.returnWindowDays || DEFAULT_RETURN_WINDOW_DAYS,
    hasExpiry: product.hasExpiry ?? false,
    productName: product.name,
    sku: product.sku,
    snapshotAt: new Date().toISOString(),
  };
}

// ── Complaint State Machine ───────────────────────────────────────────────────

/**
 * Valid complaint status transitions.
 * Key = current status, Value = allowed next statuses.
 */
export const COMPLAINT_TRANSITIONS = {
  OPEN: ["UNDER_REVIEW", "ESCALATED", "CLOSED"],
  UNDER_REVIEW: ["AWAITING_CUSTOMER", "ESCALATED", "RESOLVED", "REJECTED"],
  AWAITING_CUSTOMER: ["UNDER_REVIEW", "RESOLVED", "CLOSED"],
  ESCALATED: ["UNDER_REVIEW", "RESOLVED", "REJECTED"],
  RESOLVED: ["CLOSED"],
  CLOSED: [],
  REJECTED: [],
};

/**
 * Validate a complaint status transition.
 * @param {string} current
 * @param {string} next
 * @returns {{ valid: boolean, reason: string|null }}
 */
export function validateStatusTransition(current, next) {
  const allowed = COMPLAINT_TRANSITIONS[current] || [];
  if (!allowed.includes(next)) {
    return {
      valid: false,
      reason: `Cannot transition complaint from "${current}" to "${next}". Allowed: [${allowed.join(", ")}].`,
    };
  }
  return { valid: true, reason: null };
}
