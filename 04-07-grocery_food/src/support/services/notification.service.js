/**
 * notification.service.js
 * ───────────────────────
 * Sends real-time socket events and in-app notifications for support events.
 * Uses the existing Socket.io `io` instance from app.js.
 *
 * Room naming convention (must match app.js):
 *   - Customer:    user_{userId}
 *   - Driver:      driver_{driverId}
 *   - Restaurant:  restaurant_{restaurantId}
 *   - Admin:       admin_room  (all admins join this on login)
 */

let _io = null;

/**
 * Initialize with the Socket.io server instance.
 * Called once in app.js after io is created.
 * @param {import("socket.io").Server} io
 */
export function initNotificationService(io) {
  _io = io;
}

/**
 * Internal helper — emit if io is available.
 * @param {string} room
 * @param {string} event
 * @param {object} payload
 */
function emit(room, event, payload) {
  if (!_io) {
    console.warn("[NotificationService] Socket.io not initialized. Skipping emit:", event);
    return;
  }
  _io.to(room).emit(event, { ...payload, emittedAt: new Date().toISOString() });
}

// ── Complaint Events ─────────────────────────────────────────────────────────

export function notifyComplaintCreated(complaint) {
  // Notify the customer
  emit(`user_${complaint.userId}`, "complaint_created", {
    ticketNumber: complaint.ticketNumber,
    status: complaint.status,
    message: `Your complaint ${complaint.ticketNumber} has been received. We'll respond within the SLA.`,
  });

  // Notify admin room
  emit("admin_room", "new_complaint", {
    complaintId: complaint.id,
    ticketNumber: complaint.ticketNumber,
    category: complaint.category,
    priority: complaint.priority,
  });
}

export function notifyComplaintStatusChanged(complaint, previousStatus) {
  emit(`user_${complaint.userId}`, "complaint_update", {
    ticketNumber: complaint.ticketNumber,
    previousStatus,
    newStatus: complaint.status,
    message: getComplaintStatusMessage(complaint.status, complaint.ticketNumber),
  });
}

export function notifyComplaintMessage(message, complaint) {
  if (message.senderRole !== "CUSTOMER") {
    // Notify customer of new agent/admin reply
    emit(`user_${complaint.userId}`, "complaint_message", {
      ticketNumber: complaint.ticketNumber,
      message: message.message,
      senderRole: message.senderRole,
    });
  } else {
    // Notify admin room of customer reply
    emit("admin_room", "complaint_customer_reply", {
      complaintId: complaint.id,
      ticketNumber: complaint.ticketNumber,
    });
  }
}

export function notifyComplaintEscalated(complaint) {
  emit("admin_room", "complaint_escalated", {
    complaintId: complaint.id,
    ticketNumber: complaint.ticketNumber,
    priority: complaint.priority,
  });
}

// ── Return Events ────────────────────────────────────────────────────────────

export function notifyReturnStatusChanged(returnRequest, newStatus) {
  emit(`user_${returnRequest.userId}`, "return_status_update", {
    returnNumber: returnRequest.returnNumber,
    status: newStatus,
    message: getReturnStatusMessage(newStatus, returnRequest.returnNumber),
  });
}

// ── Refund Events ────────────────────────────────────────────────────────────

export function notifyRefundProcessed(refundTransaction) {
  emit(`user_${refundTransaction.userId}`, "refund_processed", {
    refundNumber: refundTransaction.refundNumber,
    amount: refundTransaction.amount,
    method: refundTransaction.method,
    message: `Your refund of ₹${refundTransaction.amount} has been processed via ${refundTransaction.method}.`,
  });
}

export function notifyRefundFailed(refundTransaction) {
  emit(`user_${refundTransaction.userId}`, "refund_failed", {
    refundNumber: refundTransaction.refundNumber,
    reason: refundTransaction.failureReason,
    message: `Your refund could not be processed. Our team will retry shortly.`,
  });

  // Alert admin
  emit("admin_room", "refund_failed_alert", {
    refundId: refundTransaction.id,
    refundNumber: refundTransaction.refundNumber,
    userId: refundTransaction.userId,
    amount: refundTransaction.amount,
    failureReason: refundTransaction.failureReason,
  });
}

// ── Exchange Events ──────────────────────────────────────────────────────────

export function notifyExchangeStatusChanged(exchangeRequest, newStatus) {
  emit(`user_${exchangeRequest.userId}`, "exchange_status_update", {
    exchangeNumber: exchangeRequest.exchangeNumber,
    status: newStatus,
    message: getExchangeStatusMessage(newStatus, exchangeRequest.exchangeNumber),
  });
}

// ── Message Formatters ───────────────────────────────────────────────────────

function getComplaintStatusMessage(status, ticketNumber) {
  const messages = {
    UNDER_REVIEW: `Your complaint ${ticketNumber} is now under review by our team.`,
    AWAITING_CUSTOMER: `We need more information about your complaint ${ticketNumber}. Please check the ticket.`,
    ESCALATED: `Your complaint ${ticketNumber} has been escalated for priority handling.`,
    RESOLVED: `Your complaint ${ticketNumber} has been resolved. Please rate your experience.`,
    CLOSED: `Your complaint ${ticketNumber} has been closed.`,
    REJECTED: `Your complaint ${ticketNumber} could not be resolved in your favour. Please contact support.`,
  };
  return messages[status] || `Your complaint ${ticketNumber} status has been updated to ${status}.`;
}

function getReturnStatusMessage(status, returnNumber) {
  const messages = {
    APPROVED: `Your return request ${returnNumber} has been approved. We will arrange a pickup soon.`,
    REJECTED: `Your return request ${returnNumber} was not approved. Please check the details.`,
    PICKUP_SCHEDULED: `Pickup for your return ${returnNumber} has been scheduled.`,
    PICKED_UP: `Your return items have been picked up. Inspection is underway.`,
    COMPLETED: `Your return ${returnNumber} is complete. Refund will be processed shortly.`,
  };
  return messages[status] || `Return ${returnNumber} status updated to ${status}.`;
}

function getExchangeStatusMessage(status, exchangeNumber) {
  const messages = {
    APPROVED: `Your exchange ${exchangeNumber} has been approved. We will arrange pickup of the original item.`,
    REJECTED: `Your exchange ${exchangeNumber} request was declined.`,
    REPLACEMENT_ORDERED: `Replacement for your exchange ${exchangeNumber} is on its way!`,
    COMPLETED: `Your exchange ${exchangeNumber} is complete!`,
  };
  return messages[status] || `Exchange ${exchangeNumber} updated to ${status}.`;
}
