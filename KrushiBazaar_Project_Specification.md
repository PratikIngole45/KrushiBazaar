# KrushiBazaar — Complete Project Specification & Build Guide

> **Instructions to AI**: This document is the complete specification for building the **KrushiBazaar** platform — a smart agricultural marketplace. Read this entire document carefully before writing any code. Follow every module, database schema, API endpoint, and UI/UX guideline described below. Ask clarifying questions if anything is ambiguous. Build the project incrementally, module by module, in the order specified.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Core Problem Statement](#2-core-problem-statement)
3. [User Roles & Permissions](#3-user-roles--permissions)
4. [Technology Stack](#4-technology-stack)
5. [Project Structure](#5-project-structure)
6. [Database Schema (MongoDB)](#6-database-schema-mongodb)
7. [Authentication & Security](#7-authentication--security)
8. [Module 1: Landing Page](#8-module-1-landing-page)
9. [Module 2: Authentication (Login/Register)](#9-module-2-authentication-loginregister)
10. [Module 3: Farmer Dashboard](#10-module-3-farmer-dashboard)
11. [Module 4: Market Price Dashboard (APMC Prices)](#11-module-4-market-price-dashboard-apmc-prices)
12. [Module 5: Crop Listing (Farmer Creates Listing)](#12-module-5-crop-listing-farmer-creates-listing)
13. [Module 6: Buyer Marketplace](#13-module-6-buyer-marketplace)
14. [Module 7: Interactive Maps & Navigation](#14-module-7-interactive-maps--navigation)
15. [Module 8: Real-Time Chat System](#15-module-8-real-time-chat-system)
16. [Module 9: Offer & Negotiation System](#16-module-9-offer--negotiation-system)
17. [Module 10: Token Advance Payment](#17-module-10-token-advance-payment)
18. [Module 11: Deal Completion Workflow](#18-module-11-deal-completion-workflow)
19. [Module 12: Notifications](#19-module-12-notifications)
20. [Module 13: Rating & Review System](#20-module-13-rating--review-system)
21. [Module 14: AI-Powered Features](#21-module-14-ai-powered-features)
22. [Module 15: Analytics Dashboard](#22-module-15-analytics-dashboard)
23. [Module 16: Government Schemes Section](#23-module-16-government-schemes-section)
24. [Module 17: Weather Dashboard](#24-module-17-weather-dashboard)
25. [Module 18: Multilingual Support](#25-module-18-multilingual-support)
26. [Module 19: Admin Panel](#26-module-19-admin-panel)
27. [Additional Suggested Features](#27-additional-suggested-features)
28. [API Endpoints Reference](#28-api-endpoints-reference)
29. [UI/UX Design Guidelines](#29-uiux-design-guidelines)
30. [Deployment & DevOps](#30-deployment--devops)
31. [Build Order (Step-by-Step)](#31-build-order-step-by-step)

---

## 1. Project Overview

**KrushiBazaar** (कृषीबाजार) is a full-stack web application (with future mobile app scope) that serves as a **smart agricultural marketplace**. It connects **Farmers** directly with **Buyers** (Agents, Traders, Wholesalers, Retailers) to:

- Eliminate unnecessary middlemen
- Provide transparent, real-time APMC market prices
- Enable direct farmer-buyer communication
- Facilitate fair pricing and negotiation
- Reduce transportation costs via location-based discovery
- Build trust through ratings and verified profiles

**Target Users**: Farmers and crop buyers primarily from Maharashtra, India — with scalability to all Indian states.

**Primary Language**: The UI must support **English**, **Hindi (हिंदी)**, and **Marathi (मराठी)** from day one.

---

## 2. Core Problem Statement

Indian farmers face these critical problems:

1. **Information Asymmetry** — Farmers don't know real-time market prices across different APMC mandis (markets). Middlemen exploit this gap.
2. **Middleman Dependency** — Multiple layers of middlemen eat into farmer profits. A farmer selling soybean at ₹4,800 might see it sold at ₹5,500 in the mandi just 50 km away.
3. **No Direct Buyer Access** — Farmers have no platform to directly reach buyers, agents, or retailers.
4. **Transportation Waste** — Without knowing which buyer is nearby or which mandi offers the best price, farmers waste money on unnecessary transport.
5. **Trust Deficit** — No mechanism to verify buyer reliability or track deal history.

**KrushiBazaar solves ALL of these** by providing a unified platform with real-time prices, direct listing, chat, negotiation, and location-based matching.

---

## 3. User Roles & Permissions

### 3.1 Farmer

**Description**: A farmer who grows crops and wants to sell them at the best possible price.

**Capabilities**:
| Feature | Access |
|---|---|
| Register / Login | ✅ |
| Create & manage profile | ✅ |
| Add farm GPS location | ✅ |
| Upload profile photo | ✅ |
| Verify phone via OTP | ✅ |
| View APMC market prices | ✅ |
| Create crop listings | ✅ |
| Upload crop images/videos | ✅ |
| Set expected & minimum prices | ✅ |
| View incoming buyer offers | ✅ |
| Accept / Reject / Counter offers | ✅ |
| Chat with buyers (1-to-1) | ✅ |
| Receive token advance payment | ✅ |
| Mark deal as completed | ✅ |
| View transaction history | ✅ |
| View analytics (sales, revenue) | ✅ |
| Receive notifications | ✅ |
| Rate buyers after deal | ✅ |
| View government schemes | ✅ |
| View weather dashboard | ✅ |
| Get AI price recommendations | ✅ |
| View demand predictions | ✅ |
| Access community forum | ✅ |

**Farmer Profile Fields**:
```
{
  fullName: String (required),
  mobileNumber: String (required, unique, 10-digit Indian),
  email: String (optional),
  profileImage: String (Cloudinary URL),
  address: {
    fullAddress: String,
    state: String (required),
    district: String (required),
    taluka: String (required),
    village: String (required),
    pincode: String
  },
  farmLocation: {
    type: "Point",
    coordinates: [longitude, latitude]  // GeoJSON format
  },
  farmSize: {
    value: Number,
    unit: String  // "Acre", "Hectare", "Guntha"
  },
  mainCrops: [String],  // ["Soybean", "Cotton", "Wheat"]
  aadhaarVerified: Boolean (default: false),
  bankDetails: {
    accountNumber: String,
    ifscCode: String,
    bankName: String,
    accountHolderName: String,
    upiId: String
  },
  isVerified: Boolean,
  rating: { average: Number, count: Number },
  createdAt: Date,
  updatedAt: Date
}
```

---

### 3.2 Buyer / Agent

**Description**: A buyer, agent, trader, wholesaler, or retailer who wants to purchase crops directly from farmers.

**Capabilities**:
| Feature | Access |
|---|---|
| Register / Login | ✅ |
| Create & manage profile | ✅ |
| Browse all crop listings | ✅ |
| Search & filter crops | ✅ |
| View farmer details & location | ✅ |
| View crop images/videos | ✅ |
| Send offer to farmer | ✅ |
| Negotiate price | ✅ |
| Chat with farmer (1-to-1) | ✅ |
| Pay token advance | ✅ |
| Track active purchases | ✅ |
| View transaction history | ✅ |
| Rate farmer after deal | ✅ |
| Save/bookmark favorite farmers | ✅ |
| Save/bookmark favorite listings | ✅ |
| View APMC market prices | ✅ |
| Get route navigation to farmer | ✅ |
| Receive notifications | ✅ |
| View analytics (purchases, spending) | ✅ |
| Set crop alerts (notify when specific crop is listed) | ✅ |

**Buyer Profile Fields**:
```
{
  fullName: String (required),
  companyName: String (optional),
  buyerType: String (enum: "Agent", "Trader", "Wholesaler", "Retailer", "Individual"),
  mobileNumber: String (required, unique),
  email: String (optional),
  profileImage: String (Cloudinary URL),
  address: {
    fullAddress: String,
    state: String (required),
    district: String (required),
    taluka: String,
    pincode: String
  },
  gstNumber: String (optional),
  businessLicense: String (optional),
  isVerified: Boolean,
  rating: { average: Number, count: Number },
  savedFarmers: [ObjectId],      // references to Farmer IDs
  savedListings: [ObjectId],     // references to CropListing IDs
  cropAlerts: [{                 // get notified when this crop is listed nearby
    cropName: String,
    maxDistance: Number,          // in km
    maxPrice: Number
  }],
  createdAt: Date,
  updatedAt: Date
}
```

---

### 3.3 Admin (Backend Management)

**Description**: Platform administrators who manage the system.

**Capabilities**:
- Manage all users (farmers, buyers)
- Approve/reject verifications
- Manage APMC market price data
- View platform analytics
- Manage reported content
- Send platform-wide notifications
- Manage government schemes content
- View all transactions
- Manage crop categories and varieties

---

## 4. Technology Stack

### Frontend
| Technology | Purpose |
|---|---|
| **React.js (v18+)** | UI Library |
| **Vite** | Build tool (faster than CRA) |
| **React Router v6** | Client-side routing |
| **Redux Toolkit** | Global state management |
| **RTK Query** | API data fetching & caching |
| **Tailwind CSS v3** | Utility-first styling |
| **Headless UI** or **Radix UI** | Accessible UI components |
| **React Hook Form** | Form management |
| **Zod** | Form validation |
| **Framer Motion** | Animations |
| **React-Toastify** | Toast notifications |
| **i18next + react-i18next** | Internationalization (English, Hindi, Marathi) |
| **Leaflet.js** or **Mapbox GL** | Interactive maps (free tier friendly) |
| **Socket.io-client** | Real-time chat |
| **Chart.js** or **Recharts** | Analytics charts |
| **Swiper.js** | Image carousels |
| **date-fns** | Date formatting |

### Backend
| Technology | Purpose |
|---|---|
| **Node.js (v18+)** | Runtime |
| **Express.js** | Web framework |
| **MongoDB Atlas** | Cloud database |
| **Mongoose (v7+)** | ODM for MongoDB |
| **Socket.io** | Real-time WebSocket communication |
| **JWT (jsonwebtoken)** | Authentication tokens |
| **bcryptjs** | Password hashing |
| **Twilio** or **MSG91** | OTP SMS verification |
| **Cloudinary** | Image/video upload & storage |
| **Multer** | File upload middleware |
| **Razorpay SDK** | Payment processing |
| **Node-cron** | Scheduled jobs (price updates, alerts) |
| **Nodemailer** | Email notifications |
| **helmet** | Security headers |
| **cors** | Cross-origin handling |
| **express-rate-limit** | API rate limiting |
| **winston** | Logging |
| **joi** or **zod** | Server-side validation |

### DevOps & Deployment
| Technology | Purpose |
|---|---|
| **Vercel** | Frontend deployment |
| **Render** or **Railway** | Backend deployment |
| **MongoDB Atlas** | Cloud database hosting |
| **Cloudinary** | Media CDN |
| **GitHub Actions** | CI/CD pipeline |
| **dotenv** | Environment variable management |

---

## 5. Project Structure

### Frontend (`/client`)
```
client/
├── public/
│   ├── locales/
│   │   ├── en/translation.json
│   │   ├── hi/translation.json
│   │   └── mr/translation.json
│   ├── favicon.ico
│   └── index.html
├── src/
│   ├── api/
│   │   └── apiSlice.js              # RTK Query base API
│   ├── app/
│   │   └── store.js                 # Redux store configuration
│   ├── assets/
│   │   ├── images/
│   │   └── icons/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Navbar.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── ConfirmDialog.jsx
│   │   │   ├── Pagination.jsx
│   │   │   ├── SearchBar.jsx
│   │   │   ├── FilterPanel.jsx
│   │   │   ├── StarRating.jsx
│   │   │   ├── ImageUploader.jsx
│   │   │   ├── LanguageSwitcher.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── landing/
│   │   │   ├── HeroSection.jsx
│   │   │   ├── FeaturesSection.jsx
│   │   │   ├── StatsSection.jsx
│   │   │   ├── TestimonialsSection.jsx
│   │   │   └── HowItWorksSection.jsx
│   │   ├── farmer/
│   │   │   ├── CropListingForm.jsx
│   │   │   ├── CropListingCard.jsx
│   │   │   ├── MyListings.jsx
│   │   │   ├── IncomingOffers.jsx
│   │   │   ├── FarmerStats.jsx
│   │   │   └── PriceRecommendation.jsx
│   │   ├── buyer/
│   │   │   ├── CropCard.jsx
│   │   │   ├── CropDetailModal.jsx
│   │   │   ├── OfferForm.jsx
│   │   │   ├── SavedListings.jsx
│   │   │   ├── BuyerStats.jsx
│   │   │   └── CropAlertForm.jsx
│   │   ├── market/
│   │   │   ├── MarketPriceTable.jsx
│   │   │   ├── MarketPriceCard.jsx
│   │   │   ├── PriceTrendChart.jsx
│   │   │   └── MarketFilter.jsx
│   │   ├── chat/
│   │   │   ├── ChatWindow.jsx
│   │   │   ├── ChatList.jsx
│   │   │   ├── MessageBubble.jsx
│   │   │   └── ChatInput.jsx
│   │   ├── map/
│   │   │   ├── MapView.jsx
│   │   │   ├── FarmerMarker.jsx
│   │   │   └── RouteDisplay.jsx
│   │   ├── payment/
│   │   │   ├── TokenPayment.jsx
│   │   │   └── TransactionHistory.jsx
│   │   ├── weather/
│   │   │   └── WeatherWidget.jsx
│   │   └── schemes/
│   │       ├── SchemeCard.jsx
│   │       └── SchemeDetail.jsx
│   ├── features/
│   │   ├── auth/
│   │   │   ├── authSlice.js
│   │   │   └── authApiSlice.js
│   │   ├── crops/
│   │   │   ├── cropSlice.js
│   │   │   └── cropApiSlice.js
│   │   ├── market/
│   │   │   └── marketApiSlice.js
│   │   ├── chat/
│   │   │   ├── chatSlice.js
│   │   │   └── chatApiSlice.js
│   │   ├── offers/
│   │   │   └── offerApiSlice.js
│   │   ├── payment/
│   │   │   └── paymentApiSlice.js
│   │   └── notifications/
│   │       ├── notificationSlice.js
│   │       └── notificationApiSlice.js
│   ├── hooks/
│   │   ├── useAuth.js
│   │   ├── useSocket.js
│   │   ├── useGeolocation.js
│   │   └── useDebounce.js
│   ├── pages/
│   │   ├── LandingPage.jsx
│   │   ├── LoginPage.jsx
│   │   ├── RegisterPage.jsx
│   │   ├── OTPVerificationPage.jsx
│   │   ├── farmer/
│   │   │   ├── FarmerDashboard.jsx
│   │   │   ├── CreateListing.jsx
│   │   │   ├── MyListings.jsx
│   │   │   ├── MarketPrices.jsx
│   │   │   ├── FarmerProfile.jsx
│   │   │   ├── Offers.jsx
│   │   │   ├── Transactions.jsx
│   │   │   └── Analytics.jsx
│   │   ├── buyer/
│   │   │   ├── BuyerDashboard.jsx
│   │   │   ├── Marketplace.jsx
│   │   │   ├── CropDetail.jsx
│   │   │   ├── BuyerProfile.jsx
│   │   │   ├── MyOffers.jsx
│   │   │   ├── SavedItems.jsx
│   │   │   ├── Transactions.jsx
│   │   │   └── Analytics.jsx
│   │   ├── ChatPage.jsx
│   │   ├── MapExplorer.jsx
│   │   ├── WeatherPage.jsx
│   │   ├── SchemesPage.jsx
│   │   ├── NotificationsPage.jsx
│   │   └── NotFoundPage.jsx
│   ├── utils/
│   │   ├── constants.js
│   │   ├── helpers.js
│   │   ├── formatCurrency.js
│   │   └── indianStatesData.js       # States → Districts → Talukas mapping
│   ├── i18n/
│   │   └── i18n.js                   # i18next configuration
│   ├── styles/
│   │   └── index.css                 # Global styles + Tailwind directives
│   ├── App.jsx
│   └── main.jsx
├── .env
├── tailwind.config.js
├── vite.config.js
└── package.json
```

### Backend (`/server`)
```
server/
├── config/
│   ├── db.js                        # MongoDB connection
│   ├── cloudinary.js                # Cloudinary config
│   ├── razorpay.js                  # Razorpay config
│   └── socket.js                    # Socket.io config
├── controllers/
│   ├── authController.js
│   ├── farmerController.js
│   ├── buyerController.js
│   ├── cropListingController.js
│   ├── marketPriceController.js
│   ├── chatController.js
│   ├── offerController.js
│   ├── paymentController.js
│   ├── reviewController.js
│   ├── notificationController.js
│   ├── weatherController.js
│   ├── schemeController.js
│   └── adminController.js
├── models/
│   ├── User.js
│   ├── FarmerProfile.js
│   ├── BuyerProfile.js
│   ├── CropListing.js
│   ├── Offer.js
│   ├── Chat.js
│   ├── Message.js
│   ├── Transaction.js
│   ├── Review.js
│   ├── MarketPrice.js
│   ├── Notification.js
│   ├── SavedListing.js
│   ├── CropAlert.js
│   ├── GovernmentScheme.js
│   └── CropCategory.js
├── middleware/
│   ├── authMiddleware.js            # JWT verification
│   ├── roleMiddleware.js            # Role-based access control
│   ├── uploadMiddleware.js          # Multer file upload
│   ├── rateLimiter.js
│   ├── errorHandler.js
│   └── validateRequest.js
├── routes/
│   ├── authRoutes.js
│   ├── farmerRoutes.js
│   ├── buyerRoutes.js
│   ├── cropListingRoutes.js
│   ├── marketPriceRoutes.js
│   ├── chatRoutes.js
│   ├── offerRoutes.js
│   ├── paymentRoutes.js
│   ├── reviewRoutes.js
│   ├── notificationRoutes.js
│   ├── weatherRoutes.js
│   ├── schemeRoutes.js
│   └── adminRoutes.js
├── services/
│   ├── otpService.js
│   ├── smsService.js
│   ├── emailService.js
│   ├── priceRecommendationService.js
│   ├── demandPredictionService.js
│   └── notificationService.js
├── utils/
│   ├── generateToken.js
│   ├── sendResponse.js
│   ├── asyncHandler.js
│   ├── AppError.js
│   └── indianLocations.js           # State/District/Taluka data
├── jobs/
│   ├── marketPriceFetcher.js        # Cron job to fetch APMC prices
│   ├── weatherUpdater.js            # Cron job to update weather
│   └── cropAlertChecker.js          # Check & send crop alerts
├── seeds/
│   ├── cropCategories.js
│   ├── sampleMarketPrices.js
│   └── governmentSchemes.js
├── .env
├── server.js                        # Entry point
└── package.json
```

---

## 6. Database Schema (MongoDB)

### 6.1 User (Base authentication model)
```javascript
const UserSchema = new mongoose.Schema({
  mobileNumber: { type: String, required: true, unique: true },
  password: { type: String, required: true },  // hashed with bcrypt
  role: { type: String, enum: ['farmer', 'buyer', 'admin'], required: true },
  isPhoneVerified: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  otp: { type: String },
  otpExpiry: { type: Date },
  refreshToken: { type: String },
  lastLogin: { type: Date },
  fcmToken: { type: String },  // for push notifications
}, { timestamps: true });
```

### 6.2 FarmerProfile
```javascript
const FarmerProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  fullName: { type: String, required: true },
  email: { type: String },
  profileImage: { type: String },  // Cloudinary URL
  address: {
    fullAddress: String,
    state: { type: String, required: true },
    district: { type: String, required: true },
    taluka: { type: String, required: true },
    village: { type: String, required: true },
    pincode: String
  },
  farmLocation: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number] }  // [longitude, latitude]
  },
  farmSize: {
    value: Number,
    unit: { type: String, enum: ['Acre', 'Hectare', 'Guntha'] }
  },
  mainCrops: [String],
  aadhaarNumber: { type: String },  // stored encrypted
  aadhaarVerified: { type: Boolean, default: false },
  bankDetails: {
    accountNumber: String,  // stored encrypted
    ifscCode: String,
    bankName: String,
    accountHolderName: String,
    upiId: String
  },
  isVerified: { type: Boolean, default: false },
  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  },
  totalListings: { type: Number, default: 0 },
  totalSales: { type: Number, default: 0 },
  totalRevenue: { type: Number, default: 0 },
  preferredLanguage: { type: String, enum: ['en', 'hi', 'mr'], default: 'mr' }
}, { timestamps: true });

// Create 2dsphere index for geospatial queries
FarmerProfileSchema.index({ farmLocation: '2dsphere' });
```

### 6.3 BuyerProfile
```javascript
const BuyerProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  fullName: { type: String, required: true },
  companyName: { type: String },
  buyerType: { 
    type: String, 
    enum: ['Agent', 'Trader', 'Wholesaler', 'Retailer', 'Individual'], 
    required: true 
  },
  email: { type: String },
  profileImage: { type: String },
  address: {
    fullAddress: String,
    state: { type: String, required: true },
    district: { type: String, required: true },
    taluka: String,
    pincode: String
  },
  gstNumber: { type: String },
  businessLicense: { type: String },
  isVerified: { type: Boolean, default: false },
  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  },
  savedFarmers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'FarmerProfile' }],
  savedListings: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CropListing' }],
  cropAlerts: [{
    cropName: String,
    cropCategory: String,
    maxDistance: Number,     // km
    maxPrice: Number,
    state: String,
    district: String,
    isActive: { type: Boolean, default: true }
  }],
  totalPurchases: { type: Number, default: 0 },
  totalSpending: { type: Number, default: 0 },
  preferredLanguage: { type: String, enum: ['en', 'hi', 'mr'], default: 'en' }
}, { timestamps: true });
```

### 6.4 CropCategory (Master Data)
```javascript
const CropCategorySchema = new mongoose.Schema({
  categoryName: { type: String, required: true },   // "Oilseeds", "Cereals", "Pulses", "Vegetables", "Fruits", "Spices", "Cash Crops", "Fiber Crops"
  categoryNameHi: String,
  categoryNameMr: String,
  crops: [{
    name: String,
    nameHi: String,
    nameMr: String,
    varieties: [String],
    icon: String,
    defaultUnit: String
  }],
  isActive: { type: Boolean, default: true }
});
```

### 6.5 CropListing
```javascript
const CropListingSchema = new mongoose.Schema({
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'FarmerProfile', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  // Crop Details
  cropName: { type: String, required: true },
  cropCategory: { type: String, required: true },
  cropVariety: { type: String },
  description: { type: String },
  
  // Quantity & Pricing
  quantity: { type: Number, required: true },
  unit: { type: String, enum: ['Kg', 'Quintal', 'Ton', 'Dozen', 'Piece'], required: true },
  expectedPrice: { type: Number, required: true },   // per unit
  minimumPrice: { type: Number, required: true },     // per unit — lowest the farmer will accept
  
  // Quality
  qualityGrade: { type: String, enum: ['A', 'B', 'C', 'Premium'] },
  isOrganic: { type: Boolean, default: false },
  moisturePercentage: { type: Number },
  harvestDate: { type: Date },
  shelfLife: { type: String },  // "7 days", "30 days"
  
  // Location (pickup point)
  pickupLocation: {
    fullAddress: { type: String, required: true },
    state: { type: String, required: true },
    district: { type: String, required: true },
    taluka: { type: String, required: true },
    village: { type: String },
    pincode: String,
    coordinates: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number] }  // [longitude, latitude]
    }
  },
  
  // Media
  images: [{ type: String }],    // Cloudinary URLs (max 5)
  videos: [{ type: String }],    // Cloudinary URLs (max 2)
  
  // Contact
  contactNumber: { type: String, required: true },
  whatsappNumber: { type: String },
  
  // Status
  status: { 
    type: String, 
    enum: ['active', 'sold', 'expired', 'archived', 'paused'], 
    default: 'active' 
  },
  
  // Metrics
  viewCount: { type: Number, default: 0 },
  offerCount: { type: Number, default: 0 },
  
  // Deal Info (populated when sold)
  soldTo: { type: mongoose.Schema.Types.ObjectId, ref: 'BuyerProfile' },
  soldPrice: { type: Number },
  soldDate: { type: Date },
  
  // Auto-expire
  expiryDate: { type: Date },   // auto-set to 30 days from creation
  
}, { timestamps: true });

CropListingSchema.index({ 'pickupLocation.coordinates': '2dsphere' });
CropListingSchema.index({ cropName: 'text', description: 'text', cropCategory: 'text' });
CropListingSchema.index({ status: 1, cropCategory: 1, 'pickupLocation.state': 1 });
```

### 6.6 MarketPrice (APMC Mandi Prices)
```javascript
const MarketPriceSchema = new mongoose.Schema({
  cropName: { type: String, required: true },
  cropCategory: { type: String },
  variety: { type: String },
  
  // Price data (in ₹ per Quintal)
  minPrice: { type: Number, required: true },
  maxPrice: { type: Number, required: true },
  avgPrice: { type: Number, required: true },
  modalPrice: { type: Number },  // most common trading price
  
  // Market details
  marketName: { type: String, required: true },      // "Akot APMC"
  marketCode: { type: String },
  state: { type: String, required: true },
  district: { type: String, required: true },
  taluka: { type: String },
  
  // Date
  priceDate: { type: Date, required: true },
  
  // Trend (compared to previous day)
  priceChange: { type: Number },          // ₹ change
  priceChangePercent: { type: Number },   // % change
  trend: { type: String, enum: ['up', 'down', 'stable'] },
  
  source: { type: String, default: 'agmarknet' },  // data source
  
}, { timestamps: true });

MarketPriceSchema.index({ cropName: 1, marketName: 1, priceDate: -1 });
MarketPriceSchema.index({ state: 1, district: 1 });
MarketPriceSchema.index({ cropName: 'text', marketName: 'text' });
```

### 6.7 Offer
```javascript
const OfferSchema = new mongoose.Schema({
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'CropListing', required: true },
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'BuyerProfile', required: true },
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'FarmerProfile', required: true },
  
  // Offer details
  offeredPrice: { type: Number, required: true },   // per unit
  offeredQuantity: { type: Number },
  message: { type: String },
  
  // Status
  status: { 
    type: String, 
    enum: ['pending', 'accepted', 'rejected', 'countered', 'expired', 'withdrawn'], 
    default: 'pending' 
  },
  
  // Counter offer
  counterPrice: { type: Number },
  counterMessage: { type: String },
  
  // Negotiation history
  negotiationHistory: [{
    actor: { type: String, enum: ['farmer', 'buyer'] },
    price: Number,
    message: String,
    action: { type: String, enum: ['offer', 'counter', 'accept', 'reject'] },
    timestamp: { type: Date, default: Date.now }
  }],
  
  // Token payment reference
  tokenPaymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' },
  
  expiresAt: { type: Date },  // offer expires in 48 hours
  
}, { timestamps: true });
```

### 6.8 Chat & Message
```javascript
const ChatSchema = new mongoose.Schema({
  participants: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['farmer', 'buyer'] }
  }],
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'CropListing' },
  offerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer' },
  lastMessage: {
    content: String,
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: Date,
    type: String
  },
  isActive: { type: Boolean, default: true },
  unreadCount: {
    type: Map,
    of: Number,
    default: {}
  }
}, { timestamps: true });

const MessageSchema = new mongoose.Schema({
  chatId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat', required: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String },
  type: { 
    type: String, 
    enum: ['text', 'image', 'voice', 'location', 'offer', 'system'], 
    default: 'text' 
  },
  mediaUrl: { type: String },         // for image/voice messages
  offerDetails: {                      // for offer-type messages
    price: Number,
    quantity: Number,
    status: String
  },
  isRead: { type: Boolean, default: false },
  readAt: { type: Date },
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

MessageSchema.index({ chatId: 1, createdAt: -1 });
```

### 6.9 Transaction
```javascript
const TransactionSchema = new mongoose.Schema({
  offerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer', required: true },
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'CropListing', required: true },
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'FarmerProfile', required: true },
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'BuyerProfile', required: true },
  
  // Payment details
  type: { type: String, enum: ['token_advance', 'full_payment', 'refund'], required: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  
  // Razorpay
  razorpayOrderId: { type: String },
  razorpayPaymentId: { type: String },
  razorpaySignature: { type: String },
  
  // Status
  status: { 
    type: String, 
    enum: ['initiated', 'pending', 'completed', 'failed', 'refunded'], 
    default: 'initiated' 
  },
  
  paymentMethod: { type: String },  // "UPI", "Card", "Net Banking"
  
  // Deal completion
  dealStatus: {
    type: String,
    enum: ['token_paid', 'pickup_scheduled', 'pickup_completed', 'deal_completed', 'deal_cancelled'],
  },
  pickupDate: { type: Date },
  completedAt: { type: Date },
  
  // Cancellation
  cancelReason: { type: String },
  refundAmount: { type: Number },
  refundedAt: { type: Date },
  
}, { timestamps: true });
```

### 6.10 Review
```javascript
const ReviewSchema = new mongoose.Schema({
  transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', required: true },
  reviewerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reviewedUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reviewerRole: { type: String, enum: ['farmer', 'buyer'] },
  
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String },
  
  // Specific ratings
  qualityRating: { type: Number, min: 1, max: 5 },      // buyer rates crop quality
  communicationRating: { type: Number, min: 1, max: 5 }, // both
  reliabilityRating: { type: Number, min: 1, max: 5 },   // both — did they honor the deal?
  
  response: {  // reviewed user can respond
    comment: String,
    respondedAt: Date
  },
  
  isVerified: { type: Boolean, default: true },  // from verified transaction
}, { timestamps: true });
```

### 6.11 Notification
```javascript
const NotificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { 
    type: String, 
    enum: [
      'new_offer', 'offer_accepted', 'offer_rejected', 'offer_countered',
      'new_message', 'payment_received', 'payment_sent',
      'deal_completed', 'deal_cancelled',
      'new_review', 'listing_expiring',
      'price_alert', 'crop_alert',
      'system', 'scheme_update', 'weather_alert'
    ], 
    required: true 
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  data: {                                   // contextual data for deep linking
    listingId: mongoose.Schema.Types.ObjectId,
    offerId: mongoose.Schema.Types.ObjectId,
    chatId: mongoose.Schema.Types.ObjectId,
    transactionId: mongoose.Schema.Types.ObjectId,
  },
  isRead: { type: Boolean, default: false },
  readAt: { type: Date },
}, { timestamps: true });

NotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
```

### 6.12 GovernmentScheme
```javascript
const GovernmentSchemeSchema = new mongoose.Schema({
  title: { type: String, required: true },
  titleHi: String,
  titleMr: String,
  description: { type: String, required: true },
  descriptionHi: String,
  descriptionMr: String,
  category: { 
    type: String, 
    enum: ['subsidy', 'insurance', 'loan', 'training', 'equipment', 'other'] 
  },
  eligibility: String,
  benefits: String,
  applicationLink: String,
  state: String,           // blank = central government scheme
  isActive: { type: Boolean, default: true },
  validFrom: Date,
  validTo: Date,
  imageUrl: String,
}, { timestamps: true });
```

---

## 7. Authentication & Security

### Registration Flow
1. User selects role: Farmer or Buyer
2. Enters mobile number + password
3. OTP is sent via SMS (Twilio/MSG91)
4. User enters OTP to verify phone
5. User completes profile setup
6. JWT access token (15min) + refresh token (7 days) issued

### Login Flow
1. User enters mobile number + password
2. Server validates credentials
3. JWT access token + refresh token returned
4. Stored in httpOnly cookies (preferred) or localStorage

### Security Measures
- **Passwords**: Hashed with bcrypt (salt rounds: 12)
- **JWT**: Access token (15 min), Refresh token (7 days)
- **Rate Limiting**: 100 requests per 15 minutes per IP (general), 5 OTP requests per hour
- **Input Validation**: All inputs validated with Joi/Zod on server
- **CORS**: Only allow frontend domain
- **Helmet.js**: Security headers
- **File Upload**: Max 5MB per image, only JPEG/PNG/WebP allowed
- **Sensitive Data**: Aadhaar, bank details encrypted at rest (AES-256)
- **XSS Prevention**: Sanitize all user inputs before storing
- **MongoDB Injection Prevention**: Use parameterized queries (Mongoose handles this)

---

## 8. Module 1: Landing Page

### Purpose
First page users see. Must communicate the platform's value instantly and direct users to login/register.

### Sections (Top to Bottom)

#### 8.1 Navigation Bar
- KrushiBazaar logo (left)
- Language switcher (EN | हिंदी | मराठी)
- "Login" and "Register" buttons (right)
- Sticky on scroll

#### 8.2 Hero Section
- **Background**: Gradient with subtle farm imagery
- **Headline**: "अपनी फसल का सही दाम पाएं" (Get the Right Price for Your Crops)
- **Subheadline**: "Connect directly with buyers. No middlemen. Better prices."
- **Two CTA Buttons**:
  - 🌾 "I'm a Farmer — Sell My Crops" → Farmer registration
  - 🛒 "I'm a Buyer — Find Crops" → Buyer registration
- **Animated illustration**: Farmer → Platform → Buyer flow

#### 8.3 How It Works
Three-step visual flow:
1. **List Your Crop** — Add photos, set price, share location
2. **Get Offers** — Buyers browse and send offers
3. **Complete the Deal** — Chat, negotiate, receive payment

#### 8.4 Features Section (Cards with Icons)
- 📊 Real-Time APMC Prices
- 💬 Direct Farmer-Buyer Chat
- 🗺️ Map-Based Crop Discovery
- 🤝 Fair Negotiation System
- 💳 Secure Token Payment
- ⭐ Trusted Ratings & Reviews
- 🌤️ Weather Dashboard
- 🏛️ Government Schemes Info
- 🤖 AI Price Recommendations

#### 8.5 Live Statistics (Animated Counters)
- 👨‍🌾 Total Farmers Registered
- 🏢 Total Buyers Registered
- 🌾 Active Crop Listings
- ✅ Successful Deals Completed
- 📈 Average Price Increase for Farmers

#### 8.6 Testimonials Section
- Farmer success stories (carousel)
- "I got 15% more than mandi price using KrushiBazaar" — Ramesh, Akola

#### 8.7 Market Price Preview
- Show a few live market prices (top crops from user's state)
- "See all prices →" link to full market price page (accessible without login)

#### 8.8 Download App Section (Future)
- "Coming Soon on Google Play & App Store"

#### 8.9 Footer
- About KrushiBazaar
- Contact Us
- Terms & Conditions
- Privacy Policy
- Social media links
- "Made with ❤️ for Indian Farmers"

---

## 9. Module 2: Authentication (Login/Register)

### Login Page
- Two prominent tabs/cards: **"Farmer Login"** and **"Buyer Login"**
- Each tab opens a login form:
  - Mobile Number (with +91 prefix, 10-digit validation)
  - Password
  - "Forgot Password?" link
  - "Login" button
  - "New here? Register" link
- After login → redirect to respective dashboard (Farmer Dashboard or Buyer Dashboard)

### Registration Page
- Step-by-step wizard (3 steps):
  
  **Step 1: Account Setup**
  - Select Role: Farmer / Buyer
  - Mobile Number
  - Password (min 8 chars, must include number)
  - Confirm Password
  
  **Step 2: OTP Verification**
  - Enter 6-digit OTP sent to mobile
  - Resend OTP option (after 30 seconds)
  - Timer countdown
  
  **Step 3: Profile Setup**
  - For Farmer: Name, State, District, Taluka, Village, Profile Photo, Farm Location (auto-detect GPS or manual pin on map)
  - For Buyer: Name, Company (optional), Buyer Type, State, District, GST (optional)

### Forgot Password
- Enter mobile number → receive OTP → set new password

---

## 10. Module 3: Farmer Dashboard

### Layout
- **Left Sidebar**: Navigation menu
- **Top Bar**: Profile avatar, notification bell (with count badge), language switcher
- **Main Content Area**: Dynamic based on selected menu

### Sidebar Menu Items
1. 🏠 Dashboard (Overview)
2. 🌾 My Listings
3. ➕ Create Listing
4. 📊 Market Prices
5. 💰 Offers & Deals
6. 💬 Messages (Chat)
7. 💳 Transactions
8. 📈 Analytics
9. 🌤️ Weather
10. 🏛️ Govt. Schemes
11. 👤 My Profile
12. ⚙️ Settings
13. 🚪 Logout

### Dashboard Overview Page
- **Welcome Banner**: "नमस्कार, [Farmer Name]! 🌾"
- **Quick Stats Cards**:
  - Active Listings: [count]
  - Pending Offers: [count]
  - This Month's Sales: ₹[amount]
  - Average Rating: ⭐ [rating]
- **Recent Activity**: Latest offers, messages, price changes
- **AI Recommendation Card**: "Based on today's market, Soybean price is ₹5500. List now to get the best price!"
- **Quick Actions**: "Create New Listing" button, "View Market Prices" button

---

## 11. Module 4: Market Price Dashboard (APMC Prices)

> **This is one of the MOST IMPORTANT modules.** Farmers rely on this to make informed selling decisions.

### Data Source
- Use **Agmarknet API** (https://agmarknet.gov.in) or scrape data from government sources
- If API is unavailable, create a system where admin can manually update prices
- Run a **cron job every 6 hours** to fetch latest prices

### Main Layout

#### Top Section: Filters
Arranged horizontally (or collapsible on mobile):
- **State** (dropdown — default: user's state)
- **District** (dropdown — populated based on state)
- **Taluka** (dropdown — populated based on district)
- **Market Name** (dropdown — populated based on taluka/district)
- **Crop Category** (dropdown: Oilseeds, Cereals, Pulses, Vegetables, Fruits, etc.)
- **Crop Name** (dropdown or searchable select)
- **Date** (date picker — default: today)
- **Search Bar**: Free text search across crop name, market name
- **Reset Filters** button

#### State → District → Taluka Cascade Example
```
Maharashtra →
  Akola →
    Akot, Telhara, Balapur, Patur, Murtizapur, Barshi Takli, Akola
  Amravati →
    Amravati, Achalpur, Chandur Railway, Morshi, Warud, Daryapur, Anjangaon Surji, Chikhaldara, Nandgaon Khandeshwar, Dharni, Chandur Bazar, Dhamangaon Railway, Bhatkuli, Tiosa
  Buldhana →
    ...
  Washim →
    ...
  ...
```

#### Price Table (Main View)
| Crop | Variety | Market | Min (₹/Q) | Max (₹/Q) | Avg (₹/Q) | Change | Trend | Date |
|---|---|---|---|---|---|---|---|---|
| Soybean | Yellow | Akot APMC | 5,100 | 5,600 | 5,350 | +120 | 📈 | Today |
| Cotton | Long Staple | Akola APMC | 7,200 | 7,800 | 7,500 | -80 | 📉 | Today |
| Wheat | Lokwan | Amravati APMC | 2,800 | 3,100 | 2,950 | 0 | ➡️ | Today |

- Green color for price increase, Red for decrease, Gray for stable
- Each row expandable to show 7-day / 30-day price chart

#### Price Cards View (Alternative)
Grid of cards (mobile-friendly), each showing:
- Crop name + icon
- Market name
- Min / Max / Avg prices
- Trend arrow + percentage change
- Sparkline chart (7-day trend)

#### Price Trend Charts
- Line chart: Price trend over last 7/15/30/90 days
- Comparison: Same crop across different markets
- Seasonal trends: Compare same month across years

#### AI Price Insight Panel (Sidebar)
- "Best Market for Soybean Today: Akot APMC (₹5,350 avg)"
- "Price Trend: Soybean prices expected to rise 5% in next 2 weeks"
- "Recommended Listing Price: ₹5,400 - ₹5,600"

#### Favorites / Watchlist
- Farmer can "star" specific crops + markets to create a personal watchlist
- Watchlist displayed at top of market price page
- Push notification when watched crop price changes significantly (>5%)

---

## 12. Module 5: Crop Listing (Farmer Creates Listing)

### Create Listing Form (Multi-Step Wizard)

#### Step 1: Crop Details
- **Crop Category** (dropdown): Oilseeds, Cereals, Pulses, Vegetables, Fruits, Spices, Cash Crops, Fiber Crops, Fodder, Flowers
- **Crop Name** (searchable dropdown — auto-populated from category)
- **Crop Variety** (dropdown — auto-populated from crop)
- **Description** (textarea): "Fresh soybean from my farm, harvested 3 days ago. No pesticide used."
- **Quantity Available** (number input)
- **Unit** (dropdown): Kg, Quintal, Ton, Dozen, Piece
- **Harvest Date** (date picker)
- **Shelf Life** (dropdown): 1-3 days, 3-7 days, 7-15 days, 15-30 days, 30+ days

#### Step 2: Quality & Pricing
- **Quality Grade** (radio): Premium, A, B, C
- **Organic** (toggle): Yes / No
- **Moisture Percentage** (slider: 0-30%)
- **Expected Price** (₹ per unit) — with AI suggestion badge: "Market Avg: ₹5,350"
- **Minimum Acceptable Price** (₹ per unit) — "Lowest price you'll accept"
- **Price Comparison Helper**: Shows current market rates for this crop nearby

#### Step 3: Location & Pickup
- **Pickup Address** (text)
- **State → District → Taluka → Village** (cascading dropdowns, pre-filled from farmer profile)
- **Pincode**
- **Map Pin** (interactive map): Farmer drops a pin or uses "Use My Current Location" button
- GPS coordinates auto-captured

#### Step 4: Images & Contact
- **Upload Crop Images** (drag-and-drop or camera capture, max 5 images, max 5MB each)
- Image preview with delete option
- **Upload Video** (optional, max 2, max 30MB)
- **Contact Number** (pre-filled from profile, editable)
- **WhatsApp Number** (optional)

#### Step 5: Preview & Publish
- Full preview of listing as buyers will see it
- Edit any section
- **"Publish Listing"** button
- Auto-sets expiry to 30 days

### My Listings Page
- Tab view: Active | Sold | Expired | Paused
- Each listing card shows:
  - Crop name, image thumbnail
  - Quantity, price
  - Status badge
  - View count, offer count
  - Actions: Edit, Pause, Delete, View Offers
- Bulk actions: Pause all, Delete expired

---

## 13. Module 6: Buyer Marketplace

### Layout
- **Top**: Search bar + filter toggles
- **Left Panel**: Advanced filters (collapsible on mobile)
- **Main Area**: Crop listing grid/list
- **Map Toggle**: Switch between list view and map view

### Search
- Instant search across: crop name, variety, farmer name, location
- Recent searches saved
- Search suggestions (autocomplete)

### Filters Panel
- **Crop Category** (multi-select checkboxes)
- **Crop Name** (searchable dropdown)
- **Price Range** (dual slider: ₹0 — ₹50,000/Q)
- **Quantity Range** (min-max)
- **Distance** (radius slider: 10km — 500km — from buyer's location)
- **Quality Grade** (checkboxes: Premium, A, B, C)
- **Organic Only** (toggle)
- **State → District → Taluka** (cascading)
- **Harvest Date** (date range)
- **Farmer Rating** (minimum rating slider)
- **Active Filters Chips** (shown at top, removable)

### Sorting Options
- Lowest Price First
- Highest Price First
- Nearest First (requires buyer location)
- Recently Added
- Most Viewed
- Best Rated Farmer

### Crop Listing Card (Grid View)
```
┌─────────────────────────────┐
│  [Crop Image]               │
│  ──────────────────────     │
│  🌾 Soybean — Yellow        │
│  📍 Akot, Akola, MH         │
│  💰 ₹5,400/Quintal          │
│  📦 50 Quintals Available    │
│  ⭐ 4.5 (12 reviews)        │
│  🕐 Listed 2 hours ago      │
│  ──────────────────────     │
│  [View Details]  [♡ Save]   │
└─────────────────────────────┘
```

### Crop Detail Page (Full Page)
When buyer clicks "View Details":

- **Image Gallery** (swipeable carousel with zoom)
- **Crop Information Table**: All details from listing
- **Price Comparison**: "Market Average: ₹5,350 | This Listing: ₹5,400"
- **Farmer Info Card**: Name, rating, location, verified badge, member since
- **Map**: Shows pickup location with route from buyer's location, distance, estimated travel time
- **Action Buttons**:
  - 💬 "Chat with Farmer" → opens chat
  - 💰 "Make an Offer" → opens offer modal
  - ♡ "Save Listing"
  - 📞 "Call Farmer" (click-to-call)
  - 📱 "WhatsApp" (click-to-WhatsApp)
  - 🗺️ "Get Directions" (opens Google Maps navigation)
- **Similar Listings**: Other listings for same crop nearby

---

## 14. Module 7: Interactive Maps & Navigation

### Technology
Use **Leaflet.js with OpenStreetMap** (free, no API key needed) or **Mapbox** (generous free tier).

### Map Explorer Page (Full-Screen Map)
- Shows all active crop listings as pins on the map
- Clustered markers for zoomed-out view
- Each pin color-coded by crop category:
  - 🟢 Vegetables
  - 🟡 Cereals
  - 🔵 Oilseeds
  - 🔴 Fruits
  - 🟤 Pulses
  - etc.
- Click pin → popup with crop card (name, price, quantity, farmer)
- "View Details" button in popup → opens full crop detail page

### Farmer Location on Listing
- Interactive map showing exact pickup location
- Buyer's current location (if permission granted)
- Auto-calculated route between buyer and farmer
- Distance in km and estimated travel time
- "Open in Google Maps" button for turn-by-turn navigation

### Nearby Listings
- "Show crops within [10/25/50/100/200] km" radius selector
- Sorted by distance
- Map auto-adjusts to show results

### Buyer Location Features
- Auto-detect buyer location via browser Geolocation API
- Manual location entry option
- "Search near [City Name]" option

---

## 15. Module 8: Real-Time Chat System

### Technology
- **Socket.io** for real-time bidirectional communication
- Messages stored in MongoDB for persistence

### Chat Entry Points
- From crop detail page → "Chat with Farmer" button
- From offer page → "Discuss Offer" button
- From chat list → existing conversations

### Chat Interface
- **Left Panel**: Chat list (contacts with last message preview, unread badge, timestamps)
- **Right Panel**: Active chat window

### Chat List Item
```
┌─────────────────────────────────┐
│ [Avatar] Ramesh Patil           │
│ 🌾 Re: Soybean (50Q)           │
│ "What is your final price?"     │
│                      2 min ago  │
│                         [2] 🔵  │  ← unread count
└─────────────────────────────────┘
```

### Chat Window Features
- **Header**: User name, online/offline status, crop listing link
- **Message Area**: Scrollable, infinite scroll for history
- **Message Types**:
  - Text messages
  - Image sharing (crop photos)
  - Voice notes (record and send)
  - Location sharing (pin on map)
  - Offer messages (structured card showing price/quantity/status)
  - System messages ("Offer accepted", "Deal completed")
- **Read Receipts**: ✓ Sent, ✓✓ Delivered, ✓✓ Read (blue)
- **Online Indicator**: Green dot when user is online
- **Typing Indicator**: "Ramesh is typing..."
- **Input Area**: Text input, attach button (image/voice/location), send button
- **Quick Actions**: "Send Offer", "Share Location", "Send Crop Photos"

### Chat Behavior
- Chat is linked to a specific crop listing
- When deal is completed, chat remains accessible but shows "Deal Completed" banner
- Notification sound for new messages
- Push notification when app is in background

---

## 16. Module 9: Offer & Negotiation System

### Flow
```
Buyer sends offer → Farmer receives notification → Farmer reviews →
  → Accept (deal confirmed)
  → Reject (buyer notified)
  → Counter (sends new price back to buyer)
    → Buyer accepts counter
    → Buyer sends new counter
    → Buyer withdraws
```

### Make Offer Modal (Buyer Side)
```
┌──────────────────────────────────────┐
│   Make Offer for Soybean (50Q)       │
│   ─────────────────────────────      │
│   Listing Price: ₹5,400/Quintal     │
│   Market Average: ₹5,350/Quintal    │
│                                      │
│   Your Offer: ₹ [______]/Quintal    │
│   Quantity:    [______] Quintals     │
│   Message:     [________________]    │
│                [________________]    │
│                                      │
│   Total: ₹ [calculated]             │
│                                      │
│   [Cancel]          [Send Offer]     │
└──────────────────────────────────────┘
```

### Farmer's Offer Inbox
- List of all received offers, sorted by newest
- Each offer card shows:
  - Buyer name, rating, company
  - Offered price vs listing price (visual comparison bar)
  - Quantity requested
  - Buyer message
  - Time received
  - Actions: Accept | Reject | Counter | Chat

### Negotiation History
- Timeline view of all back-and-forth:
  ```
  Buyer offered ₹5,200 → You countered ₹5,350 → Buyer accepted ₹5,350
  ```
- Price negotiation visualized as a chart/bar

### Offer Expiry
- Offers auto-expire in 48 hours if not responded to
- Warning notification sent 6 hours before expiry

---

## 17. Module 10: Token Advance Payment

### Purpose
Buyer can pay a small token amount to "book" the crop, showing serious intent. This protects the farmer from no-shows.

### Token Amounts (Predefined Options)
- ₹500
- ₹1,000
- ₹2,000
- ₹5,000
- Custom amount (with max limit of ₹10,000)

### Payment Flow
1. Offer is accepted by farmer
2. System prompts buyer: "Pay token to confirm booking"
3. Buyer selects amount
4. Razorpay payment gateway opens (supports UPI, Card, Net Banking, Wallet)
5. Payment processed → Transaction recorded
6. Farmer receives notification: "₹[amount] token received from [Buyer Name]"
7. Listing status changes to "Booked"

### Refund Policy
- If farmer cancels: Full refund to buyer
- If buyer cancels within 24 hours: Full refund
- If buyer cancels after 24 hours: 50% refund (configurable)
- Disputes handled by admin

### Payment Security
- All payments via Razorpay (PCI DSS compliant)
- Server-side payment verification using Razorpay signature validation
- Payment receipts generated (PDF downloadable)

---

## 18. Module 11: Deal Completion Workflow

### Full Lifecycle
```
1. Farmer creates listing ─────────── [Status: Active]
2. Buyer sends offer ──────────────── [Offer: Pending]
3. Farmer accepts offer ───────────── [Offer: Accepted]
4. Buyer pays token (optional) ────── [Status: Booked, Payment: Token Paid]
5. Farmer & buyer coordinate pickup ─ [Status: Pickup Scheduled]
   (via chat — agree on date/time)
6. Buyer picks up crop ───────────── [Status: Pickup Completed]
7. Either party marks deal done ───── [Status: Deal Completed]
8. Both parties rate each other ───── [Reviews submitted]
9. Listing auto-archived ─────────── [Status: Archived]
```

### Deal Tracker (Both Farmer & Buyer)
Visual progress tracker (stepper/timeline) showing current stage of every active deal.

### Auto-Archive
- When deal is marked completed:
  - Listing status → "sold"
  - Listing removed from marketplace search
  - Listing data preserved in database for analytics
  - Transaction recorded

### Deal Cancellation
- Either party can cancel before pickup
- Reason required (dropdown: "Found better price", "Crop quality issues", "Personal reasons", etc.)
- Token refund processed as per policy
- Cancelled deals tracked (too many cancellations = warning/lower trust score)

---

## 19. Module 12: Notifications

### Types & Triggers

#### For Farmers
| Trigger | Notification |
|---|---|
| New offer received | "🛒 New offer for your Soybean — ₹5,200/Q from Suresh Traders" |
| Offer accepted by buyer | "✅ Suresh accepted your counter offer of ₹5,350/Q" |
| New chat message | "💬 New message from Suresh regarding Soybean listing" |
| Token payment received | "💰 ₹2,000 token received from Suresh for Soybean" |
| Deal completed | "✅ Deal completed! Soybean sold to Suresh for ₹5,350/Q" |
| New review received | "⭐ Suresh rated you 5 stars!" |
| Market price significant change | "📈 Soybean price up 8% at Akot APMC — ₹5,500 avg" |
| Listing expiring | "⏰ Your Soybean listing expires in 3 days" |
| Crop demand alert | "🔥 High demand for Cotton in Amravati region" |
| Weather alert | "🌧️ Heavy rain expected in Akola tomorrow" |
| New government scheme | "🏛️ New subsidy available for organic farmers" |

#### For Buyers
| Trigger | Notification |
|---|---|
| Offer accepted | "✅ Ramesh accepted your offer for Soybean — ₹5,350/Q" |
| Offer rejected | "❌ Your offer for Soybean was declined by Ramesh" |
| Counter offer received | "🔄 Ramesh countered: ₹5,350/Q (you offered ₹5,200/Q)" |
| New chat message | "💬 New message from Ramesh" |
| Crop alert match | "🌾 New Soybean listing near you — 50Q at ₹5,400/Q" |
| Deal completed | "✅ Deal completed! Purchased Soybean from Ramesh" |
| Payment confirmation | "💳 ₹2,000 token payment successful" |
| Listing updated | "📝 Ramesh updated the Soybean listing price" |
| Saved listing sold | "⚠️ A listing you saved has been sold" |

### Delivery Channels
1. **In-App Notifications** (bell icon with badge count)
2. **Push Notifications** (browser/mobile — via Firebase Cloud Messaging)
3. **SMS** (critical notifications only — OTP, payment confirmations)
4. **Email** (daily digest, weekly summary — optional)

### Notification Center UI
- Dropdown from bell icon showing latest 20 notifications
- "Mark all as read"
- Click notification → navigate to relevant page
- Full notification page with filters: All, Offers, Messages, Payments, Alerts

---

## 20. Module 13: Rating & Review System

### When Reviews are Triggered
- After deal is marked as "Completed"
- Both farmer and buyer get a prompt to rate each other
- Reminder notification after 24 hours if not reviewed
- Review window: 7 days after deal completion

### Review Form
```
Rate your experience with [Name]:

Overall Rating: ⭐⭐⭐⭐⭐ (1-5)

Specific Ratings:
  Crop Quality:    ⭐⭐⭐⭐⭐  (buyer only)
  Communication:   ⭐⭐⭐⭐⭐
  Reliability:     ⭐⭐⭐⭐⭐

Comment: [___________________________]

[Submit Review]
```

### Display
- On farmer/buyer profile page
- Average rating shown on listing cards
- Review list with responses
- Verified deal badge on reviews (from actual transactions)

### Trust Score (Calculated)
Formula: `TrustScore = (AvgRating * 20) + (TotalDeals * 2) + (VerifiedProfile ? 10 : 0) + (MemberDays / 30)`
- Displayed as a badge: "Trusted Seller", "Verified Buyer"

---

## 21. Module 14: AI-Powered Features

### 14.1 Smart Price Recommendation (For Farmers)
When creating a listing, the system automatically suggests:
- **Recommended Price**: Based on current APMC rates for that crop in nearby markets
- **Price Range**: Min–Max that balances speed of sale vs. profit
- **Market Comparison**: "Your price is 5% above Akot APMC average"

**Algorithm**:
```
recommendedPrice = (
  nearbyMarketAvg * 0.4 +
  stateMarketAvg * 0.3 +
  last7DaysAvg * 0.2 +
  demandFactor * 0.1
)
```

### 14.2 Demand Prediction
- Display "🔥 High Demand" or "❄️ Low Demand" badges on crop categories
- Based on:
  - Number of buyer searches for that crop
  - Number of buyer crop alerts for that crop
  - Number of offers sent for that crop category
  - Seasonal patterns

### 14.3 Best Market Finder
- "Which nearby APMC offers the best price for my crop?"
- Shows top 5 markets sorted by average price for the farmer's crop
- Includes distance and estimated transport cost (basic calculation)

### 14.4 Price Alert System
- Farmer sets alert: "Notify me when Soybean crosses ₹5,500 at Akot APMC"
- System monitors and sends notification when threshold is hit

### 14.5 Crop Listing Insights
- After listing is published: "Similar crops are selling in 3-5 days"
- "Crops with images get 4x more views"
- "Add more details to increase buyer interest"

---

## 22. Module 15: Analytics Dashboard

### Farmer Analytics
- **Total Listings** (all time / this month)
- **Active vs Sold vs Expired** (pie chart)
- **Revenue** (line chart — monthly)
- **Top Selling Crops** (bar chart)
- **Average Selling Price vs Market Price** (comparison)
- **Offers Received** (count by month)
- **Average Deal Completion Time** (days)
- **Rating Trend** (line chart)
- **View Count per Listing** (bar chart)

### Buyer Analytics
- **Total Purchases** (all time / this month)
- **Total Spending** (line chart — monthly)
- **Top Purchased Crops** (bar chart)
- **Average Purchase Price vs Market Price** (comparison)
- **Offers Sent vs Accepted** (funnel chart)
- **Favorite Markets** (where they buy most)
- **Average Negotiation Discount** (how much they save)

### Charts Library
Use **Recharts** or **Chart.js** with responsive containers.

---

## 23. Module 16: Government Schemes Section

### Purpose
Help farmers discover and access government agricultural schemes, subsidies, and programs.

### Content Categories
1. **Central Government Schemes**
   - PM-Kisan Samman Nidhi (₹6,000/year direct transfer)
   - Pradhan Mantri Fasal Bima Yojana (Crop Insurance)
   - Kisan Credit Card
   - PM-KUSUM (Solar pumps)
   - Soil Health Card
   - e-NAM (National Agriculture Market)
   
2. **State Government Schemes** (Maharashtra Focus)
   - Mahatma Jyotirao Phule Shetkari Karjmukti Yojana
   - Nanaji Deshmukh Krushi Sanjivani Yojana
   - Gopinath Munde Shetkari Apghat Vima Yojana
   
3. **Subsidies**
   - Seed subsidy
   - Fertilizer subsidy
   - Equipment/machinery subsidy
   - Drip irrigation subsidy
   
4. **Agricultural Loans**
   - SBI Kisan Credit Card
   - Bank of Maharashtra Agri Loans
   
5. **Training Programs**
   - KVK (Krishi Vigyan Kendra) training
   - Organic farming workshops

### Scheme Card UI
```
┌──────────────────────────────────┐
│  🏛️ PM-Kisan Samman Nidhi       │
│  ──────────────────────────      │
│  Get ₹6,000/year directly in    │
│  your bank account              │
│                                  │
│  Category: Direct Benefit       │
│  Eligibility: All farmers       │
│  Status: Active ✅              │
│                                  │
│  [View Details]  [Apply Now →]  │
└──────────────────────────────────┘
```

### Scheme Detail Page
- Full description (in selected language)
- Eligibility criteria
- Benefits
- How to apply (step-by-step)
- Required documents
- Apply link (redirect to official portal)
- Helpline number

---

## 24. Module 17: Weather Dashboard

### Data Source
Use **OpenWeatherMap API** (free tier: 60 calls/min) or **WeatherAPI**.

### Features
- **Location-based**: Auto-detect farmer's location or manual entry
- **Current Weather**: Temperature, humidity, wind speed, condition (sunny/cloudy/rainy)
- **5-Day Forecast**: Daily high/low, rain probability, condition icons
- **Agricultural Alerts**:
  - Heavy rain warning → "Consider postponing harvest"
  - Frost warning → "Protect sensitive crops"
  - Heat wave → "Ensure irrigation"
  - Strong winds → "Secure crop stacks"
- **Crop-Specific Advisory**: Based on weather + farmer's listed crops
  - "Rain expected tomorrow — good for wheat sowing"
  - "High humidity — watch for fungal infections in cotton"

### Weather Widget (on Dashboard)
Small card showing current weather + today's high/low + any alerts.

---

## 25. Module 18: Multilingual Support

### Implementation
Use **i18next + react-i18next** library.

### Languages (Phase 1)
1. **English (en)** — Default
2. **Hindi (हिंदी) (hi)**
3. **Marathi (मराठी) (mr)**

### Translation File Structure
```json
// locales/en/translation.json
{
  "nav": {
    "home": "Home",
    "market_prices": "Market Prices",
    "my_listings": "My Listings",
    "messages": "Messages",
    "profile": "Profile"
  },
  "hero": {
    "title": "Get the Right Price for Your Crops",
    "subtitle": "Connect directly with buyers. No middlemen. Better prices."
  },
  "listing": {
    "crop_name": "Crop Name",
    "quantity": "Quantity Available",
    "expected_price": "Expected Price",
    "min_price": "Minimum Acceptable Price",
    "publish": "Publish Listing"
  },
  ...
}

// locales/mr/translation.json
{
  "nav": {
    "home": "मुख्यपृष्ठ",
    "market_prices": "बाजारभाव",
    "my_listings": "माझ्या यादी",
    "messages": "संदेश",
    "profile": "प्रोफाइल"
  },
  "hero": {
    "title": "तुमच्या पिकाचा योग्य भाव मिळवा",
    "subtitle": "खरेदीदारांशी थेट संपर्क साधा. दलाल नाही. चांगला भाव."
  },
  ...
}
```

### Language Switcher
- Available in Navbar: `EN | हिंदी | मराठी`
- User preference saved in profile
- All static text translated
- Crop names, categories also available in all 3 languages (from CropCategory collection)
- Market data labels translated, but crop names shown in both English + regional language

---

## 26. Module 19: Admin Panel

### Accessible at `/admin` (separate route, protected)

### Admin Dashboard
- Total Users (farmers, buyers — graphs)
- Active Listings
- Deals Completed (this week/month)
- Revenue from token payments
- Platform growth metrics

### Management Sections
1. **User Management**: View, verify, suspend, delete users
2. **Listing Management**: View all listings, flag inappropriate, remove
3. **Market Price Management**: Upload/edit APMC prices manually, configure cron jobs
4. **Scheme Management**: Add/edit/delete government schemes
5. **Crop Category Management**: Add new crops, varieties, categories
6. **Transaction Management**: View all payments, process refunds
7. **Report Management**: View reported users/listings, take action
8. **Notification Management**: Send platform-wide announcements
9. **Content Management**: FAQ, Terms, Privacy Policy
10. **Analytics**: Platform-wide analytics and reports

---

## 27. Additional Suggested Features

### 27.1 Farmer Community Forum
- Farmers can post questions and answers
- Categories: Crop advice, Equipment, Weather tips, Market discussion
- Upvote/downvote system
- Expert answers (verified agricultural experts)

### 27.2 Crop Calendar
- Visual calendar showing:
  - Best sowing time for each crop by region
  - Best harvesting time
  - Best selling window
- Personalized reminders: "It's time to sow Wheat in Akola region"

### 27.3 Transport Cost Estimator
- Calculate approximate transport cost from farmer location to nearest APMC or buyer location
- Factor in distance, fuel cost, vehicle type
- Help farmer decide: "Sell at APMC ₹5,350 – ₹200 transport = ₹5,150" vs "Sell on KrushiBazaar at ₹5,300 – ₹0 transport = ₹5,300"

### 27.4 Bulk Buying Requests
- Buyers can post "I need 500 Quintals of Soybean in Akola district"
- Farmers can respond to these requests
- Useful for wholesalers and exporters

### 27.5 Cooperative Group Selling
- Small farmers can form groups to sell collectively
- Combined quantity gets better prices
- Group listing feature: 5 farmers, each contributing 10Q = 50Q total

### 27.6 Quality Certificate Upload
- Farmers can upload lab test reports for crop quality
- Soil test results
- Organic certification
- These boost buyer confidence and justify higher prices

### 27.7 Price History Export
- Export market price data as CSV/PDF
- Useful for farmers to compare historical trends
- Print-friendly reports

### 27.8 Voice-Based Navigation (Future)
- For farmers not comfortable with typing
- Voice search: "Show soybean price in Akot"
- Voice listing: Speak crop details instead of typing
- Supported in Marathi and Hindi

### 27.9 WhatsApp Integration (Future)
- Share listing to WhatsApp
- Receive notifications on WhatsApp
- WhatsApp chatbot for price queries: "Send 'Soybean Akot' to get latest price"

### 27.10 Referral Program
- Farmers refer other farmers → both get benefits
- "Refer 5 farmers, get premium listing for free"
- Tracking referral codes

### 27.11 Seasonal Crop Insights
- "Best crops to grow this season in your region"
- Based on soil type, weather pattern, market demand
- Helps farmers plan next season

### 27.12 Loan Eligibility Checker
- Quick calculator based on land ownership, crop type, income
- Connect with partner banks
- Pre-qualified loan offers

### 27.13 Equipment Rental Marketplace (Future)
- Farmers can list equipment (tractor, harvester) for rent
- Other farmers can rent at affordable rates
- Reduces individual equipment costs

### 27.14 Cold Storage Finder
- Find nearest cold storage facilities
- Availability, pricing, contact
- Useful for perishable crops

### 27.15 Export Opportunity Section
- Connect farmers with exporters
- Show export prices for eligible crops
- Documentation guidance for exports

---

## 28. API Endpoints Reference

### Authentication
```
POST   /api/auth/register          - Register new user
POST   /api/auth/login             - Login
POST   /api/auth/send-otp          - Send OTP
POST   /api/auth/verify-otp        - Verify OTP
POST   /api/auth/refresh-token     - Refresh JWT
POST   /api/auth/forgot-password   - Initiate password reset
POST   /api/auth/reset-password    - Reset password
POST   /api/auth/logout            - Logout
```

### Farmer
```
GET    /api/farmer/profile         - Get farmer profile
PUT    /api/farmer/profile         - Update farmer profile
PUT    /api/farmer/profile/photo   - Upload profile photo
PUT    /api/farmer/location        - Update farm location
GET    /api/farmer/dashboard       - Get dashboard stats
GET    /api/farmer/analytics       - Get analytics data
```

### Buyer
```
GET    /api/buyer/profile          - Get buyer profile
PUT    /api/buyer/profile          - Update buyer profile
GET    /api/buyer/dashboard        - Get dashboard stats
GET    /api/buyer/analytics        - Get analytics data
POST   /api/buyer/saved-listings   - Save a listing
DELETE /api/buyer/saved-listings/:id - Remove saved listing
GET    /api/buyer/saved-listings   - Get saved listings
POST   /api/buyer/crop-alerts      - Create crop alert
GET    /api/buyer/crop-alerts      - Get crop alerts
DELETE /api/buyer/crop-alerts/:id  - Delete crop alert
```

### Crop Listings
```
POST   /api/listings               - Create listing
GET    /api/listings               - Get all listings (with filters, search, sort, pagination)
GET    /api/listings/:id           - Get listing details
PUT    /api/listings/:id           - Update listing
DELETE /api/listings/:id           - Delete listing
PUT    /api/listings/:id/status    - Update listing status (pause/activate)
GET    /api/listings/my            - Get farmer's own listings
GET    /api/listings/nearby        - Get listings near coordinates
POST   /api/listings/:id/images    - Upload listing images
DELETE /api/listings/:id/images/:imageId - Delete listing image
```

### Market Prices
```
GET    /api/market-prices                - Get prices (with filters)
GET    /api/market-prices/crop/:cropName - Get specific crop prices
GET    /api/market-prices/trend          - Get price trend (7/15/30/90 days)
GET    /api/market-prices/markets        - Get list of APMC markets
GET    /api/market-prices/best-market    - Get best market for a crop
GET    /api/market-prices/states         - Get states list
GET    /api/market-prices/districts/:state - Get districts for state
GET    /api/market-prices/talukas/:district - Get talukas for district
POST   /api/market-prices/watchlist      - Add to watchlist
GET    /api/market-prices/watchlist      - Get watchlist
```

### Offers
```
POST   /api/offers                 - Create offer
GET    /api/offers/received        - Get offers received (farmer)
GET    /api/offers/sent            - Get offers sent (buyer)
GET    /api/offers/:id             - Get offer details
PUT    /api/offers/:id/accept      - Accept offer
PUT    /api/offers/:id/reject      - Reject offer
PUT    /api/offers/:id/counter     - Counter offer
PUT    /api/offers/:id/withdraw    - Withdraw offer
GET    /api/offers/:id/history     - Get negotiation history
```

### Chat
```
GET    /api/chats                  - Get all chats for user
POST   /api/chats                  - Create/get chat (with user + listing)
GET    /api/chats/:id/messages     - Get messages (paginated)
POST   /api/chats/:id/messages     - Send message
PUT    /api/chats/:id/read         - Mark messages as read
```

### Payments
```
POST   /api/payments/create-order   - Create Razorpay order
POST   /api/payments/verify         - Verify payment
GET    /api/payments/transactions   - Get transaction history
GET    /api/payments/:id            - Get transaction details
POST   /api/payments/refund/:id     - Initiate refund
```

### Reviews
```
POST   /api/reviews                - Create review
GET    /api/reviews/user/:userId   - Get reviews for user
GET    /api/reviews/:id            - Get review details
POST   /api/reviews/:id/respond    - Respond to review
```

### Notifications
```
GET    /api/notifications          - Get notifications
PUT    /api/notifications/:id/read - Mark as read
PUT    /api/notifications/read-all - Mark all as read
DELETE /api/notifications/:id      - Delete notification
GET    /api/notifications/unread-count - Get unread count
```

### Weather
```
GET    /api/weather/:lat/:lon      - Get weather for location
GET    /api/weather/forecast/:lat/:lon - Get 5-day forecast
GET    /api/weather/alerts/:lat/:lon   - Get weather alerts
```

### Government Schemes
```
GET    /api/schemes                - Get all schemes (with filters)
GET    /api/schemes/:id            - Get scheme details
GET    /api/schemes/categories     - Get scheme categories
```

### Admin
```
GET    /api/admin/dashboard        - Get admin dashboard stats
GET    /api/admin/users            - Get all users
PUT    /api/admin/users/:id/verify - Verify user
PUT    /api/admin/users/:id/suspend - Suspend user
POST   /api/admin/market-prices    - Bulk upload market prices
POST   /api/admin/schemes          - Create scheme
PUT    /api/admin/schemes/:id      - Update scheme
DELETE /api/admin/schemes/:id      - Delete scheme
POST   /api/admin/notifications/broadcast - Send broadcast notification
POST   /api/admin/crop-categories  - Add crop category
```

---

## 29. UI/UX Design Guidelines

### Color Palette
```
Primary Green:     #2E7D32 (agricultural/growth theme)
Primary Dark:      #1B5E20
Accent Orange:     #F57C00 (CTA buttons, highlights)
Accent Gold:       #FFA000 (premium/price elements)
Background Light:  #F5F5F0 (warm off-white)
Background Dark:   #1A1A2E (dark mode)
Card White:        #FFFFFF
Text Primary:      #212121
Text Secondary:    #757575
Success Green:     #4CAF50
Error Red:         #E53935
Warning Amber:     #FF8F00
Info Blue:         #1E88E5
Price Up:          #4CAF50
Price Down:        #E53935
```

### Typography
- **Headings**: Poppins (Google Font) — Bold
- **Body**: Inter (Google Font) — Regular
- **Devanagari (Hindi/Marathi)**: Noto Sans Devanagari (Google Font)
- **Numbers/Prices**: Roboto Mono — for tabular alignment

### Design Principles
1. **Mobile-First**: 70% of Indian farmers use mobile. Design mobile-first, then scale up.
2. **Large Touch Targets**: Minimum 48px for buttons (farmer's hands may be rough)
3. **Simple Language**: Avoid jargon. Use simple Hindi/Marathi text.
4. **Large Text**: Minimum 16px body text (many users may have poor eyesight)
5. **High Contrast**: Ensure text is readable in outdoor sunlight
6. **Offline Indicators**: Show clear "No Internet" messages
7. **Slow Network Handling**: Skeleton loaders, compressed images, lazy loading
8. **Minimal Data Usage**: Optimize images, lazy load, paginate

### Responsive Breakpoints
- Mobile: < 640px
- Tablet: 640px – 1024px
- Desktop: > 1024px

### Animations
- Page transitions: Subtle fade-in (200ms)
- Button hover: Scale 1.02 + shadow
- Card hover: Lift shadow
- Number counters: Animate on scroll
- Loading: Custom farm-themed spinner (tractor or seed)
- Skeleton screens: For all data-loading states

---

## 30. Deployment & DevOps

### Environment Variables

#### Frontend (.env)
```
VITE_API_URL=https://api.krushibazaar.com
VITE_SOCKET_URL=wss://api.krushibazaar.com
VITE_GOOGLE_MAPS_KEY=xxxxx    # if using Google Maps
VITE_MAPBOX_TOKEN=xxxxx       # if using Mapbox
VITE_RAZORPAY_KEY_ID=xxxxx
VITE_CLOUDINARY_CLOUD_NAME=xxxxx
```

#### Backend (.env)
```
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb+srv://xxx
JWT_SECRET=xxx
JWT_REFRESH_SECRET=xxx
JWT_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d

CLOUDINARY_CLOUD_NAME=xxx
CLOUDINARY_API_KEY=xxx
CLOUDINARY_API_SECRET=xxx

RAZORPAY_KEY_ID=xxx
RAZORPAY_KEY_SECRET=xxx

TWILIO_ACCOUNT_SID=xxx      # or MSG91 API key
TWILIO_AUTH_TOKEN=xxx
TWILIO_PHONE_NUMBER=xxx

OPENWEATHER_API_KEY=xxx

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=xxx
SMTP_PASS=xxx

CLIENT_URL=https://krushibazaar.com
```

### Deployment

**Frontend**: Deploy to **Vercel**
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
cd client
vercel --prod
```

**Backend**: Deploy to **Render** or **Railway**
- Connect GitHub repo
- Set environment variables
- Auto-deploy on push to main branch

**Database**: **MongoDB Atlas** (Free tier: 512MB, M0 cluster)

### CI/CD (GitHub Actions)
```yaml
# .github/workflows/deploy.yml
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: cd client && npm ci && npm run build
      - uses: amondnet/vercel-action@v25
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: cd server && npm ci && npm test
      # Render auto-deploys from GitHub
```

---

## 31. Build Order (Step-by-Step)

> **Follow this exact order when building the project**:

### Phase 1: Foundation
1. Initialize project structure (Vite + React for frontend, Express for backend)
2. Set up MongoDB Atlas connection
3. Set up environment variables
4. Configure Tailwind CSS + design system (colors, fonts, spacing)
5. Set up i18next for multilingual support
6. Create User, FarmerProfile, BuyerProfile models
7. Build authentication: Register, Login, OTP, JWT

### Phase 2: Core Features
8. Build Landing Page (Hero, Features, Stats, Footer)
9. Build Farmer Dashboard layout (sidebar, navbar)
10. Build Buyer Dashboard layout
11. Build CropCategory + CropListing models
12. Build Crop Listing creation form (farmer)
13. Build Marketplace browse page (buyer)
14. Build crop detail page
15. Build Indian States/Districts/Talukas data utility

### Phase 3: Market Prices
16. Build MarketPrice model
17. Build Market Price Dashboard with filters
18. Seed sample APMC market price data
19. Build price trend charts
20. Build market price search

### Phase 4: Communication & Deals
21. Set up Socket.io
22. Build Chat system (models, API, UI)
23. Build Offer & Negotiation system
24. Build Notification system

### Phase 5: Transactions
25. Integrate Razorpay
26. Build Token Payment flow
27. Build Deal Completion workflow
28. Build Transaction History

### Phase 6: Maps & Location
29. Integrate Leaflet/Mapbox maps
30. Build map view for marketplace
31. Build route navigation
32. Build "nearby listings" feature

### Phase 7: Ratings, Weather, Schemes
33. Build Rating & Review system
34. Integrate Weather API
35. Build Weather Dashboard
36. Build Government Schemes section

### Phase 8: AI & Analytics
37. Build Price Recommendation engine
38. Build Analytics Dashboard (farmer + buyer)
39. Build Demand Prediction display
40. Build Crop Alerts for buyers

### Phase 9: Admin & Polish
41. Build Admin Panel
42. Implement all notifications
43. Add animations and polish
44. Performance optimization
45. Testing (unit + integration)
46. Deploy

---

## Summary

This document provides everything needed to build **KrushiBazaar** from scratch. The platform empowers Indian farmers with:
- **Fair prices** through market transparency
- **Direct buyer access** eliminating middlemen
- **Smart pricing** through AI recommendations
- **Trust** through ratings and verified transactions
- **Convenience** through maps, chat, and mobile-first design
- **Knowledge** through weather, schemes, and market insights

Build this project module by module following the build order above. Ask questions if any module's requirements are unclear.

---

*Document Version: 1.0*
*Created for: KrushiBazaar Development*
*Target: Full-Stack MERN Application*
