import 'dotenv/config';
import cors from 'cors';
import dns from 'node:dns';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import connectDB from './config/db.js';

import userRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import courseRoutes from './routes/courseRoutes.js';
import facultyRoutes from './routes/facultyRoutes.js';
import assignmentRoutes from './routes/assignmentRoutes.js';
import enrollmentRoutes from './routes/enrollmentRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { sanitizeRequest } from './middleware/securityMiddleware.js';

// DNS configuration (local development only)
if (!process.env.VERCEL) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
}

const app = express();
app.set('trust proxy', 1);

export default app;

// CORS configuration
const normalizeOrigin = (url) => url?.trim().replace(/\/+$/, '');
const envOrigins = (process.env.FRONTEND_URL || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

const allowedOrigins = new Set([
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://student-managment-system-project-mm.vercel.app',
    ...envOrigins
]);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) {
            return callback(null, true);
        }

        const normalizedOrigin = normalizeOrigin(origin);
        if (allowedOrigins.has(normalizedOrigin)) {
            return callback(null, true);
        }

        return callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204
}));

// Middleware
app.use(express.json());
app.use(sanitizeRequest);

// Root status route
app.get('/', (req, res) => {
    res.status(200).json({
        status: 'ok',
        message: 'LMS Backend API is running'
    });
});

// Connect to MongoDB before handling API requests
app.use('/api', async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        next(error);
    }
});

// Health check route (verifies MongoDB connectivity)
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        database: 'connected'
    });
});

// API routes
app.use('/api/auth', userRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Global error handler
app.use((err, req, res, next) => {
    if (err.message === 'Not allowed by CORS') {
        return res.status(403).json({ message: 'Not allowed by CORS' });
    }
    console.error('Unhandled error:', err.message);
    return res.status(err.status || 500).json({
        message: err.message || 'Internal server error'
    });
});

// Start server for local development
export const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Server startup failed:', error.message);
        process.exit(1);
    }
};

// Start only when this file is executed directly outside Vercel
if (
    !process.env.VERCEL &&
    process.argv[1] &&
    path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
    startServer();
}