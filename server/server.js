import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';
import connectDB from './config/db.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import cropListingRoutes from './routes/cropListingRoutes.js';
import marketPriceRoutes from './routes/marketPriceRoutes.js';

import { createServer } from 'http';
import { configureSocket } from './config/socket.js';
import { setIO } from './config/io.js';
import chatRoutes from './routes/chatRoutes.js';
import offerRoutes from './routes/offerRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import schemeRoutes from './routes/schemeRoutes.js';
import supportRoutes from './routes/supportRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import insightRoutes from './routes/insightRoutes.js';
import cropAlertRoutes from './routes/cropAlertRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import appealRoutes from './routes/appealRoutes.js';
import savedListingRoutes from './routes/savedListingRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import announcementRoutes from './routes/announcementRoutes.js';
import { initCronJobs } from './cron.js';

dotenv.config();

// Environment Variables Validation
const requiredEnvVars = ['MONGODB_URI', 'JWT_SECRET'];
const missingEnvVars = requiredEnvVars.filter((envVar) => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.error(`❌ CRITICAL ERROR: Missing required environment variables: ${missingEnvVars.join(', ')}`);
  console.error('Please check your .env file or server environment settings.');
  process.exit(1);
}

if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
  console.warn('⚠️ WARNING: EMAIL_USER or EMAIL_PASS is not set. Email OTP will not work.');
} else {
  console.log('✅ Email service configured.');
}

// Connect to MongoDB
connectDB();

const app = express();
const httpServer = createServer(app);
const io = configureSocket(httpServer);
app.set('io', io);
setIO(io);

// ─── Security Middleware ──────────────────────────────────────

// Explicitly disable X-Powered-By header to avoid tech stack disclosure
app.disable('x-powered-by');

// Helmet: Set security HTTP headers (CSP, HSTS, X-Frame-Options, etc.)
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// Rate Limiting: Prevent DDoS and Brute Force attacks
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api', limiter);

// Strict Rate Limiting for Authentication endpoints (prevent credential stuffing & OTP brute-force)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // limit each IP to 30 auth requests per 15 mins
  message: 'Too many authentication attempts from this IP, please try again after 15 minutes.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/send-otp', authLimiter);
app.use('/api/auth/resend-otp', authLimiter);
app.use('/api/auth/verify-otp', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);
app.use('/api/auth/verify-reset-otp', authLimiter);
app.use('/api/auth/reset-password', authLimiter);

// CORS: Restrict to known origins only
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
];
if (process.env.FRONTEND_URL) {
  const envOrigins = process.env.FRONTEND_URL.split(',').map(url => url.trim().replace(/\/$/, ''));
  allowedOrigins.push(...envOrigins);
}
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Body parsing with size limits
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ limit: '5mb', extended: true }));

// Data Sanitization against NoSQL query injection (strips keys with $ and . in-place, compatible with Express 5)
app.use((req, res, next) => {
  if (req.body && typeof req.body === 'object') mongoSanitize.sanitize(req.body);
  if (req.params && typeof req.params === 'object') mongoSanitize.sanitize(req.params);
  if (req.query && typeof req.query === 'object') mongoSanitize.sanitize(req.query);
  next();
});

// Prevent HTTP Parameter Pollution
app.use(hpp());

// HTTP request logging (dev mode: colored concise output; production: combined format)
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Default Route
app.get('/', (req, res) => {
  res.json({ status: 'KrushiBazaar API is running', environment: process.env.NODE_ENV });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/listings', cropListingRoutes);
app.use('/api/crops', cropListingRoutes);
app.use('/api/market-prices', marketPriceRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/schemes', schemeRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/insights', insightRoutes);
app.use('/api/crop-alerts', cropAlertRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/appeals', appealRoutes);
app.use('/api/saved-listings', savedListingRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/announcements', announcementRoutes);

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Initialize background tasks
initCronJobs();

httpServer.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
