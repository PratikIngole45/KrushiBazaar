import { body, param, query, validationResult } from 'express-validator';

/**
 * Input Validation Middleware for KrushiBazaar
 * 
 * Provides strict validation schemas for every endpoint that accepts user input.
 * All validators use express-validator chains and reject invalid input.
 */

// ─── Helper: Handle Validation Results ────────────────────────
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

// ─── Helper: Escape regex special characters ──────────────────
export const escapeRegex = (str) => {
  if (typeof str !== 'string') return '';
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// ═══════════════════════════════════════════════════════════════
// AUTH VALIDATORS
// ═══════════════════════════════════════════════════════════════

export const validateRegister = [
  body('mobileNumber')
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Please enter a valid 10-digit Indian mobile number'),
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number')
    .matches(/[!@#$%^&*(),.?":{}|<>]/)
    .withMessage('Password must contain at least one special character'),
  body('role')
    .isIn(['farmer', 'buyer', 'society', 'industry'])
    .withMessage('Role must be farmer, buyer, society, or industry'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s\u0900-\u097F]+$/)
    .withMessage('Name can only contain letters and spaces'),
  body('state')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('State is required'),
  body('district')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('District is required'),
  body('taluka')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Taluka is required'),
  body('village')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Village name too long'),
  body('companyName')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Company name too long'),
  body('buyerType')
    .optional()
    .isIn(['Trader', 'Retailer', 'Wholesaler', 'Processor', 'Exporter', 'Other'])
    .withMessage('Invalid buyer type'),
  handleValidationErrors,
];

export const validateLogin = [
  body('loginId')
    .trim()
    .notEmpty()
    .withMessage('Email or Mobile Number is required'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors,
];

export const validateEmail = [
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email address is required'),
  handleValidationErrors,
];

export const validateVerifyOtp = [
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email address is required'),
  body('otp')
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('OTP must be a 6-digit number'),
  handleValidationErrors,
];

export const validateResetPassword = [
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email address is required'),
  body('otp')
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('OTP must be a 6-digit number'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number')
    .matches(/[!@#$%^&*(),.?":{}|<>]/)
    .withMessage('Password must contain at least one special character'),
  handleValidationErrors,
];

// ═══════════════════════════════════════════════════════════════
// CROP LISTING VALIDATORS
// ═══════════════════════════════════════════════════════════════

export const validateCreateListing = [
  body('cropName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Crop name must be between 2 and 100 characters'),
  body('cropCategory')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Crop category is required'),
  body('cropVariety')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Crop variety too long'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must be under 2000 characters'),
  body('quantity')
    .isFloat({ min: 0.01 })
    .withMessage('Quantity must be a positive number'),
  body('unit')
    .isIn(['Kg', 'Quintal', 'Ton', 'Dozen', 'Piece'])
    .withMessage('Invalid unit'),
  body('askingPrice')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Asking price must be a positive number'),
  body('expectedPrice')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Expected price must be a positive number'),
  body('minimumPrice')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Minimum price must be a positive number'),
  body('priceValidation')
    .custom((_, { req }) => {
      const p = req.body.askingPrice || req.body.expectedPrice || req.body.minimumPrice;
      if (!p || Number(p) <= 0) {
        throw new Error('Please provide a valid asking price');
      }
      return true;
    }),
  body('qualityGrade')
    .optional()
    .isIn(['A', 'B', 'C', 'Premium'])
    .withMessage('Invalid quality grade'),
  body('isOrganic')
    .optional()
    .isBoolean()
    .withMessage('isOrganic must be a boolean'),
  body('pickupLocation')
    .isObject()
    .withMessage('Pickup location is required'),
  body('pickupLocation.fullAddress')
    .trim()
    .isLength({ min: 5, max: 500 })
    .withMessage('Full address is required (5-500 chars)'),
  body('pickupLocation.state')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('State is required'),
  body('pickupLocation.district')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('District is required'),
  body('pickupLocation.taluka')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Taluka is required'),
  body('contactNumber')
    .optional()
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Please enter a valid 10-digit Indian contact number'),
  body('images')
    .optional()
    .isArray({ max: 10 })
    .withMessage('Maximum 10 images allowed'),
  body('images.*')
    .optional()
    .isString()
    .withMessage('Each image must be a valid string'),
  handleValidationErrors,
];

// ═══════════════════════════════════════════════════════════════
// OFFER VALIDATORS
// ═══════════════════════════════════════════════════════════════

export const validateCreateOffer = [
  body('listingId')
    .isMongoId()
    .withMessage('Invalid listing ID'),
  body('offeredPrice')
    .isFloat({ min: 0.01 })
    .withMessage('Offered price must be a positive number'),
  body('quantity')
    .isFloat({ min: 0.01 })
    .withMessage('Quantity must be a positive number'),
  body('message')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Message must be under 500 characters'),
  handleValidationErrors,
];

export const validateRespondToOffer = [
  param('id')
    .isMongoId()
    .withMessage('Invalid offer ID'),
  body('status')
    .isIn(['accepted', 'rejected'])
    .withMessage('Status must be accepted or rejected'),
  handleValidationErrors,
];

// ═══════════════════════════════════════════════════════════════
// REVIEW VALIDATORS
// ═══════════════════════════════════════════════════════════════

export const validateCreateReview = [
  body('revieweeId')
    .isMongoId()
    .withMessage('Invalid reviewee ID'),
  body('listingId')
    .optional()
    .isMongoId()
    .withMessage('Invalid listing ID'),
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('comment')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Comment must be under 500 characters'),
  body('reviewerRole')
    .isIn(['farmer', 'buyer', 'society'])
    .withMessage('Reviewer role must be farmer, buyer, or society'),
  handleValidationErrors,
];

// ═══════════════════════════════════════════════════════════════
// CHAT VALIDATORS
// ═══════════════════════════════════════════════════════════════

export const validateAccessChat = [
  body('otherUserId')
    .isMongoId()
    .withMessage('Valid otherUserId is required'),
  body('listingId')
    .optional()
    .isMongoId()
    .withMessage('Invalid listing ID'),
  handleValidationErrors,
];

// ═══════════════════════════════════════════════════════════════
// CROP ALERT VALIDATORS
// ═══════════════════════════════════════════════════════════════

export const validateCreateCropAlert = [
  body('cropCategory')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Crop category must be between 2 and 50 characters'),
  body('cropName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Crop name must be between 2 and 100 characters'),
  body('maxPrice')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Max price must be a positive number'),
  body('state')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('State name too long'),
  body('district')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('District name too long'),
  handleValidationErrors,
];

// ═══════════════════════════════════════════════════════════════
// APPEAL VALIDATORS
// ═══════════════════════════════════════════════════════════════

export const validateSubmitAppeal = [
  body('mobileNumber')
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Please enter a valid 10-digit Indian mobile number'),
  body('message')
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Appeal message must be between 10 and 1000 characters'),
  handleValidationErrors,
];

// ═══════════════════════════════════════════════════════════════
// PARAM VALIDATORS (reusable)
// ═══════════════════════════════════════════════════════════════

export const validateMongoId = [
  param('id')
    .isMongoId()
    .withMessage('Invalid ID format'),
  handleValidationErrors,
];

export const validateUserIdParam = [
  param('userId')
    .isMongoId()
    .withMessage('Invalid user ID format'),
  handleValidationErrors,
];

// ═══════════════════════════════════════════════════════════════
// QUERY VALIDATORS
// ═══════════════════════════════════════════════════════════════

export const validateMarketPriceQuery = [
  query('state')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('State name too long'),
  query('district')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('District name too long'),
  query('crop')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Crop name too long'),
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search term too long'),
  handleValidationErrors,
];

export const validatePriceRecommendationQuery = [
  query('cropName')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Crop name is required (max 100 chars)'),
  query('district')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('District name too long'),
  query('state')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('State name too long'),
  handleValidationErrors,
];
