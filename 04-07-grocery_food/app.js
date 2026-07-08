import dotenv from "dotenv";
dotenv.config();
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import logger from "morgan";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { Server } from "socket.io";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// import { syncDatabase } from './src/models/index.model.js';
import { sequelize } from "./src/common/config/database.js";

// ── Module Route Indexes ───────────────────────────────────────────────────
import commonRouter from "./src/common/routes/index.js";
import groceryRouter from "./src/grocery/routes/index.js";
import farmersRouter from "./src/farmers/routes/index.js";
import restaurantsRouter from "./src/restaurants/routes/index.js";
import supportRouter from "./src/support/routes/index.js";

import { scheduleProfileCompute } from "./src/common/services/profileCompute.service.js";
import availabilityService from "./src/restaurants/services/availabilityService.js";
import { initAdExpiryService } from "./src/common/services/adExpiryService.js";
import scheduledOrderService from "./src/common/services/scheduledOrderService.js";
import { initNotificationService } from "./src/support/services/notification.service.js";

const app = express();
app.disable("etag");

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = [
  process.env.FRONTEND_URL || "http://localhost:5173",
  "http://localhost:5173",
  "http://localhost:3000",
  "http://localhost:5174",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(null, true);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// ── Middleware ─────────────────────────────────────────────────────────────────
app.use(logger("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// Serve static files
app.use("/public", express.static(path.join(__dirname, "public")));

// ── API Routes Mounting ────────────────────────────────────────────────────────

app.use("/api/common", commonRouter);
app.use("/api/grocery", groceryRouter);
app.use("/api/farmer", farmersRouter);
app.use("/api/restarant", restaurantsRouter);
app.use("/api/support", supportRouter);

// ── Health Check ───────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({ success: true, message: "Unified GroFo Backend is running 🚀" });
});

// ── 404 Handler (JSON) ─────────────────────────────────────────────────────────
app.use((req, res) => {
  res
    .status(404)
    .json({ success: false, message: `Route ${req.originalUrl} not found.` });
});

// ── Error Handling ─────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error("Unhandled Error:", err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
    error: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
});

// ── Start Server ───────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

let io;

const start = async () => {
  try {
    try {
      await sequelize.authenticate({ alter: true });
      console.log("Database connection established successfully.");
    } catch (error) {
      console.log(error);
    }

    try {
      await sequelize.sync({ force: true });
      console.log("Database synchronized.");
    } catch (error) {
      console.error(error); // Full error object with stack trace
    }

    // scheduleProfileCompute();
    // availabilityService.init();
    // initAdExpiryService();
    // scheduledOrderService.init();

    const server = http.createServer(app);

    // Initialize Socket.io
    io = new Server(server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });

    // Wire support notification service with the io instance
    initNotificationService(io);
    io.on('connection', (socket) => {
      console.log('Client connected:', socket.id);

      socket.on('register_driver', (driverId) => {
        socket.join(`driver_${driverId}`);
        console.log(`Driver ${driverId} registered and joined room.`);
      });

      // Customer room — used for scheduled order cancellation notifications
      socket.on('register_customer', (userId) => {
        socket.join(`user_${userId}`);
        console.log(`Customer ${userId} joined notification room.`);
      });

      // Restaurant dashboard room — used for new scheduled order arrivals
      socket.on('register_restaurant', (restaurantId) => {
        socket.join(`restaurant_${restaurantId}`);
        console.log(`Restaurant ${restaurantId} joined order notification room.`);
      });

      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
      });
    });

    server.listen(PORT, "0.0.0.0", () => {
      console.log(`\n🚀 Unified Server running on http://192.168.1.3:${PORT}`);
    });

    server.on("error", (err) => {
      console.error("Server error:", err.message);
      process.exit(1);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err.message);
    process.exit(1);
  }
};

start();

export { io };
export default app;
