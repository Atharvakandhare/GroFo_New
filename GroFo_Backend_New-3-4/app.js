import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import logger from 'morgan';
import http from 'http';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { syncDatabase } from './src/models/index.model.js';

// ── Routes ────────────────────────────────────────────────────────────────────
import authRouter          from './src/routes/auth.routes.js';
import storeRouter         from './src/routes/store.routes.js';
import categoryRouter      from './src/routes/category.routes.js';
import productRouter       from './src/routes/product.routes.js';
import variantRouter       from './src/routes/variant.routes.js';
import cartRouter          from './src/routes/cart.routes.js';
import orderRouter         from './src/routes/order.routes.js';
import addressRouter       from './src/routes/address.routes.js';
import reviewRouter        from './src/routes/review.routes.js';
import scheduleRouter      from './src/routes/storeSchedule.routes.js';
import farmerRouter        from './src/routes/farmer.routes.js';
import verificationRouter  from './src/routes/verification.routes.js';

const app = express();

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'http://localhost:5173',
    'http://localhost:3000',
];

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, Postman)
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        callback(new Error(`CORS: Origin "${origin}" is not allowed`));
    },
    credentials: true,              // Allow cookies / Authorization headers
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Middleware ─────────────────────────────────────────────────────────────────
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// Serve static files from public directory
app.use('/public', express.static(path.join(__dirname, 'public')));

// ── API Routes ─────────────────────────────────────────────────────────────────
app.use('/auth',           authRouter);
app.use('/api/stores',     storeRouter);
app.use('/api/categories', categoryRouter);
app.use('/api/products',   productRouter);
app.use('/api/variants',   variantRouter);
app.use('/api/cart',       cartRouter);
app.use('/api/orders',     orderRouter);
app.use('/api/addresses',  addressRouter);
app.use('/api/reviews',    reviewRouter);
app.use('/api/schedule',   scheduleRouter);
app.use('/api/farmers',     farmerRouter);
app.use('/api/verify',     verificationRouter);



// ── Health Check ───────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.json({ success: true, message: 'Grocery Marketplace API is running 🚀' });
});



// ── Start Server ───────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const start = async () => {
    try {
        await syncDatabase();
        const server = http.createServer(app);
        server.listen(PORT, () => {
            console.log(`\n🚀 Server running on http://localhost:${PORT}`);
            // console.log(`📌 API Base: http://localhost:${PORT}/`);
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

export default app;
