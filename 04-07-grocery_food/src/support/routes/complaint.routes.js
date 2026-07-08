import express from "express";
import {
  createComplaint,
  getMyComplaints,
  getComplaintById,
  addMessage,
  rateResolution,
  getAllComplaints,
  updateComplaintStatus,
  assignComplaint,
  escalateComplaint,
  createComplaintValidation,
  addMessageValidation,
  rateComplaintValidation,
} from "../controllers/complaint.controller.js";
import { authenticate, authorize } from "../../common/middlewares/auth.middleware.js";

const router = express.Router();

// All support routes require authentication
router.use(authenticate);

// ── Customer ──────────────────────────────────────────────────────────────────

// POST   /api/support/complaints           → Raise a new complaint
router.post("/", createComplaintValidation, createComplaint);

// GET    /api/support/complaints/my        → List my complaints
router.get("/my", getMyComplaints);

// GET    /api/support/complaints/:id       → Get complaint detail + thread
router.get("/:id", getComplaintById);

// POST   /api/support/complaints/:id/messages → Add message to thread
router.post("/:id/messages", addMessageValidation, addMessage);

// POST   /api/support/complaints/:id/rate  → Rate resolution (CUSTOMER only)
router.post(
  "/:id/rate",
  authorize("CUSTOMER"),
  rateComplaintValidation,
  rateResolution
);

// ── Admin / Agent ─────────────────────────────────────────────────────────────

// GET    /api/support/admin/complaints            → All complaints (paginated + filters)
router.get(
  "/admin/all",
  authorize("ADMIN", "EMPLOYEE"),
  getAllComplaints
);

// PATCH  /api/support/admin/complaints/:id/status → Update status
router.patch(
  "/admin/:id/status",
  authorize("ADMIN", "EMPLOYEE"),
  updateComplaintStatus
);

// PATCH  /api/support/admin/complaints/:id/assign → Assign to agent
router.patch(
  "/admin/:id/assign",
  authorize("ADMIN"),
  assignComplaint
);

// POST   /api/support/admin/complaints/:id/escalate → Escalate
router.post(
  "/admin/:id/escalate",
  authorize("ADMIN"),
  escalateComplaint
);

export default router;
