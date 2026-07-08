/**
 * Support Module — Route Index
 * ─────────────────────────────
 * Mounts all support sub-routers under /api/support.
 *
 * Full route table:
 * ─────────────────────────────────────────────────────────────────────────────
 * Complaints
 *   POST   /api/support/complaints              Customer: raise complaint
 *   GET    /api/support/complaints/my           Customer: list my complaints
 *   GET    /api/support/complaints/:id          Customer/Admin: get detail
 *   POST   /api/support/complaints/:id/messages Add message to thread
 *   POST   /api/support/complaints/:id/rate     Customer: rate resolution
 *   GET    /api/support/complaints/admin/all    Admin: all complaints (filtered)
 *   PATCH  /api/support/complaints/admin/:id/status  Admin: update status
 *   PATCH  /api/support/complaints/admin/:id/assign  Admin: assign agent
 *   POST   /api/support/complaints/admin/:id/escalate Admin: escalate
 *
 * Returns & Refunds
 *   POST   /api/support/returns/webhooks/razorpay   Razorpay webhook (no auth)
 *   POST   /api/support/returns                     Customer: initiate return
 *   GET    /api/support/returns/my                  Customer: list my returns
 *   GET    /api/support/returns/:id                 Customer/Admin: return detail
 *   GET    /api/support/returns/admin/all           Admin: all returns
 *   PATCH  /api/support/returns/admin/:id/approve   Admin: approve (per-item)
 *   PATCH  /api/support/returns/admin/:id/reject    Admin: reject
 *   PATCH  /api/support/returns/admin/:id/inspect   Admin: inspection notes
 *   PATCH  /api/support/returns/admin/:id/complete  Admin: complete + refund
 *   GET    /api/support/returns/admin/refunds/all   Admin: all refunds
 *   POST   /api/support/returns/admin/refunds/:id/retry Admin: retry refund
 *
 * Exchanges
 *   POST   /api/support/exchanges                          Customer: request exchange
 *   GET    /api/support/exchanges/:id                      Customer/Admin: detail
 *   PATCH  /api/support/exchanges/admin/:id/approve        Admin: approve
 *   PATCH  /api/support/exchanges/admin/:id/reject         Admin: reject
 *   PATCH  /api/support/exchanges/admin/:id/replacement-ordered  Admin: link new order
 *   PATCH  /api/support/exchanges/admin/:id/complete       Admin: complete
 *
 * Moderation
 *   GET    /api/support/moderation/queue                   Admin: review queue
 *   PATCH  /api/support/moderation/reviews/:id             Admin: moderate review
 *   POST   /api/support/moderation/users/:id/warn          Admin: warn user
 *   POST   /api/support/moderation/users/:id/suspend       Admin: suspend user
 *   POST   /api/support/moderation/users/:id/ban           Admin: ban user
 *   POST   /api/support/moderation/users/:id/reinstate     Admin: reinstate user
 *   GET    /api/support/moderation/logs                    Admin: audit logs
 * ─────────────────────────────────────────────────────────────────────────────
 */

import express from "express";
import complaintRouter from "./complaint.routes.js";
import returnRefundRouter from "./returnRefund.routes.js";
import exchangeRouter from "./exchange.routes.js";
import moderationRouter from "./moderation.routes.js";

const router = express.Router();

router.use("/complaints", complaintRouter);
router.use("/returns", returnRefundRouter);
router.use("/exchanges", exchangeRouter);
router.use("/moderation", moderationRouter);

export default router;
