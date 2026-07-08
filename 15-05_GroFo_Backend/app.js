import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import logger from 'morgan';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { sequelize } from "./src/config/database.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { syncDatabase } from './src/models/index.model.js';

// ── Shared Routes ─────────────────────────────────────────────────────────────
import authRouter from './src/routes/auth.routes.js';
import userRouter from './src/routes/user.routes.js';
import reviewRouter from './src/routes/review.routes.js';
import behaviorRouter from './src/routes/behavior.routes.js';
import notificationRouter from './src/routes/notification.routes.js';
import loyaltyRouter from './src/routes/loyalty.routes.js';
import ownerBoostRouter from './src/routes/ownerBoost.routes.js';

// ── Grocery Module Routes ─────────────────────────────────────────────────────
import storeRouter from './src/modules/grocery/routes/store.routes.js';
import categoryRouter from './src/modules/grocery/routes/category.routes.js';
import productRouter from './src/modules/grocery/routes/product.routes.js';
import variantRouter from './src/modules/grocery/routes/variant.routes.js';
import cartRouter from './src/modules/grocery/routes/cart.routes.js';
import orderRouter from './src/modules/grocery/routes/order.routes.js';
import addressRouter from './src/modules/grocery/routes/address.routes.js';
import scheduleRouter from './src/modules/grocery/routes/storeSchedule.routes.js';

// ── Farmers Module Routes ─────────────────────────────────────────────────────
import farmerRouter from './src/modules/farmers/routes/farmer.routes.js';
import verificationRouter from './src/modules/farmers/routes/verification.routes.js';

// ── Restaurant Module Routes ──────────────────────────────────────────────────
import restaurantRouter from './src/modules/restaurants/routes/restaurantRoutes.js';
import restaurantOwnerRouter from './src/modules/restaurants/routes/restaurantOwnerRoutes.js';
import driverRouter from './src/modules/restaurants/routes/driverRoutes.js';

import { scheduleProfileCompute } from './src/shared/services/profileCompute.service.js';


const app = express();

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:5174',
];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Middleware ─────────────────────────────────────────────────────────────────
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// Serve static files
app.use('/public', express.static(path.join(__dirname, 'public')));

// ── API Routes Mounting ────────────────────────────────────────────────────────

// Shared
app.use('/auth', authRouter);
app.use('/api/user', userRouter);
app.use('/api/reviews', reviewRouter);
app.use('/api/behavior', behaviorRouter);
app.use('/notifications', notificationRouter);
app.use('/api/loyalty', loyaltyRouter);
app.use('/api/owner-boost', ownerBoostRouter);

// Grocery
app.use('/api/stores', storeRouter);
app.use('/api/categories', categoryRouter);
app.use('/api/products', productRouter);
app.use('/api/variants', variantRouter);
app.use('/api/cart', cartRouter);
app.use('/api/orders', orderRouter);
app.use('/api/addresses', addressRouter);
app.use('/api/schedule', scheduleRouter);

// Farmers
app.use('/api/farmer', farmerRouter);
app.use('/api/verify', verificationRouter);

// Restaurants
app.use('/api/restaurants', restaurantRouter);
app.use('/api/restaurant-owner', restaurantOwnerRouter);
app.use('/api/driver', driverRouter);

// ── Health Check ───────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.json({ success: true, message: 'Unified GroFo Backend is running 🚀' });
});

// ── 404 Handler (JSON) ─────────────────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found.` });
});

// ── Error Handling ─────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
    console.error('Unhandled Error:', err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error',
        error: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
});

// ── Start Server ───────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

let io;

const start = async () => {
    try {
        console.log("Synchronizing database...");
        console.log(sequelize.models);
        console.log(sequelize.config);
        await syncDatabase({ alter: true });
        console.log("Database synchronized.");

        scheduleProfileCompute();

        const server = http.createServer(app);

        // Initialize Socket.io
        io = new Server(server, {
            cors: {
                origin: "*",
                methods: ["GET", "POST"]
            }
        });

        io.on('connection', (socket) => {
            console.log('Client connected:', socket.id);

            socket.on('register_driver', (driverId) => {
                socket.join(`driver_${driverId}`);
                console.log(`Driver ${driverId} registered and joined room.`);
            });

            socket.on('disconnect', () => {
                console.log('Client disconnected:', socket.id);
            });
        });

        server.listen(PORT, () => {
            console.log(`\n🚀 Unified Server running on http://localhost:${PORT}`);
        });

        server.on('error', (err) => {
            console.error('Server error:', err.message);
            process.exit(1);
        });
    } catch (err) {
        console.error('❌ Failed to start server:', err.message);
        process.exit(1);
    }
};

start();

export { io };
export default app;
