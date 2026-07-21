import rateLimit from 'express-rate-limit';

/**
 * Rate Limiting Middleware for KrushiBazaar
 * 
 * Provides tiered rate limiters for different endpoint categories.
 * Thresholds are configurable via environment variables.
 */

// ─── Auth Limiter ─────────────────────────────────────────────
// For login, register, forgot-password
// Strict: 5 attempts per 15 minutes per IP
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_AUTH) || 5,
  message: {
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
});

// ─── OTP Limiter ──────────────────────────────────────────────
// For send-otp, resend-otp
// Very strict: 3 attempts per 15 minutes per IP
export const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_OTP) || 3,
  message: {
    message: 'Too many OTP requests. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── API Limiter ──────────────────────────────────────────────
// For general authenticated API requests (GET-heavy)
// Moderate: 100 requests per 15 minutes per IP
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_API) || 100,
  message: {
    message: 'Too many requests. Please slow down and try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Write Limiter ────────────────────────────────────────────
// For POST/PUT/DELETE operations (create listing, make offer, etc.)
// Moderate-strict: 30 requests per 15 minutes per IP
export const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_WRITE) || 30,
  message: {
    message: 'Too many write requests. Please slow down and try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Global Limiter ───────────────────────────────────────────
// Catch-all for all routes — prevents extreme abuse
// Liberal: 200 requests per 15 minutes per IP
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_GLOBAL) || 200,
  message: {
    message: 'Too many requests from this IP. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
