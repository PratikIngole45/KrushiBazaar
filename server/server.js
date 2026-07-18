import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import connectDB from './config/db.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import cropListingRoutes from './routes/cropListingRoutes.js';
import marketPriceRoutes from './routes/marketPriceRoutes.js';

import { createServer } from 'http';
import { configureSocket } from './config/socket.js';
import chatRoutes from './routes/chatRoutes.js';
import offerRoutes from './routes/offerRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import schemeRoutes from './routes/schemeRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import insightRoutes from './routes/insightRoutes.js';
import cropAlertRoutes from './routes/cropAlertRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import appealRoutes from './routes/appealRoutes.js';
import savedListingRoutes from './routes/savedListingRoutes.js';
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
  console.log('✅ Email service configured for:', process.env.EMAIL_USER);
}

// Connect to MongoDB
connectDB();

const app = express();
const httpServer = createServer(app);
const io = configureSocket(httpServer);

// Middleware
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ limit: '5mb', extended: true }));

// Default Route
app.get('/', (req, res) => {
  res.send('KrushiBazaar API is running...');
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/listings', cropListingRoutes);
app.use('/api/market-prices', marketPriceRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/schemes', schemeRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/insights', insightRoutes);
app.use('/api/crop-alerts', cropAlertRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/appeals', appealRoutes);
app.use('/api/saved-listings', savedListingRoutes);

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Initialize background tasks
initCronJobs();

httpServer.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
