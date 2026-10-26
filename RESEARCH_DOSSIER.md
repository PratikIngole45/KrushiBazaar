# KrushiBazaar: Comprehensive Technical & Research Dossier
**Project Title:** KrushiBazaar – A Transparent Multi-Stakeholder Agricultural Supply Chain, Quality Inspection, and Intelligent Cooperative Marketplace Ecosystem  
**Target Publication Venue:** IEEE Conference / Journal (e.g., IEEE Access, IEEE International Conference on Smart Agriculture, IEEE Global Humanitarian Technology Conference)  
**File Location:** `RESEARCH_DOSSIER.md` (Project Root)  
**Last Updated:** 2026-10-26  
**Analysis Type:** Verified Static Codebase Extraction (Strict zero-guess policy)  

---

## 1. PROJECT OVERVIEW

### 1.1 What KrushiBazaar Is
KrushiBazaar is a multi-tier, role-based agricultural marketplace and supply chain management system built on the MERN stack (MongoDB, Express.js, React 19, Node.js) with real-time WebSocket communication (Socket.IO), Open Government Data (data.gov.in / Agmarknet), and multimodal Generative AI integration (Google Gemini).

Unlike conventional direct-to-consumer (D2C) apps or generic agricultural classifieds that assume smallholder farmers can directly market, negotiate, and deliver bulk industrial volumes to commercial buyers without quality verification, KrushiBazaar introduces an institutional intermediary model: the **Primary Agricultural Cooperative Society (PACS) / APMC Society**. The platform digitally connects and orchestrates four distinct stakeholders:
1. **Supplying Farmers**: Smallholders who list produce, receive algorithmic price recommendations benchmarked to statutory Minimum Support Prices (MSP), obtain formal procurement appointment passes, deliver produce to local society collection yards, review price offers, and receive guaranteed payments.
2. **Cooperative Societies (Societies / Mandis)**: Local agricultural cooperatives that manage procurement queues, conduct rigorous physical and chemical Quality Control (QC) laboratory inspections (evaluating impurities, moisture, pest damage, and freshness), assign standardized grades (Grades A/B/C/Premium), formulate procurement offers with automatic marketplace matching, publish certified produce directly to the buyer marketplace, assign transport logistics, and disburse farmer payments.
3. **Institutional Buyers / Agro-Industries**: Bulk buyers, food processors, wholesalers, traders, and retail chains who browse certified produce lots, place orders directly with holding societies, select delivery or self-pickup logistics, track order transit in real time, and verify two-leg financial settlements.
4. **Platform Administrators**: Superusers who monitor platform KPIs, manage user compliance and KYC verifications, resolve transaction disputes, review suspension appeals, broadcast announcements, and maintain government scheme directories.

> **Scope Note**: Warehousing storage rack allocations and QR code batch traceability were evaluated during early iterations but have been **completely removed** from the active KrushiBazaar workflow. The operational lifecycle transitions directly from Society QC Laboratory Inspection and Grading/Pricing into direct Marketplace Publishing and Logistics Delivery.

### 1.2 The Problem It Solves
The platform directly targets structural bottlenecks in traditional agricultural marketing:
- **Information Asymmetry & Middleman Price Manipulation**: Traditional unorganized mandis subject farmers to speculative commission agents. KrushiBazaar integrates live government APMC mandi price feeds and an algorithmic heuristic pricing engine that calculates fair asking rates benchmarked against statutory MSPs.
- **Unverified & Subjective Quality**: Buyers traditionally face unpredictable crop quality. KrushiBazaar enforces a digital Quality Control (QC) laboratory workflow where physical defects, moisture percentage, pest damage, and impurities are measured and recorded by society inspectors prior to grade assignment.
- **Delayed Settlements & Rural Trust Deficit**: Supply chain mistrust is resolved through a **Transparent Three-Party Payment Tracking Workflow** where financial flow is tracked across two independent legs (Buyer ➔ Society and Society ➔ Farmer) with dual confirmation modes (Online Bank UTR / DBT vs. Mandi Cash Handover Vouchers).
- **Digital & Linguistic Divide**: Rural farmers often struggle with English-only digital interfaces. KrushiBazaar embeds a multilingual interface (supporting 10 Indian languages via Google Translate and Web Speech API) alongside a voice-enabled, context-aware agricultural AI assistant.

### 1.3 Evidence of Problem Motivation in Codebase
- **Documentation Status**: *NOT FOUND IN CODE – needs author input*. Verified: Neither a root `README.md` nor a formal project proposal PDF exists in the repository root. `client/README.md` contains only default Vite React template text.
- **Code-level Evidence**:
  - `server/data/cropBenchmarks.js`: Explicitly codifies Indian Commission for Agricultural Costs and Prices (CACP) Minimum Support Prices (MSP) for 2024–2026 seasons across Cereals, Pulses, Oilseeds, Vegetables, Fruits, and Fiber crops.
  - `server/models/CropListing.js`: Implements the crop supply chain state machine from initial listing (`listed`) through procurement invitation (`society_requested`), mandi drop-off (`farmer_delivered`), laboratory inspection (`inspected`), grading (`graded`), price offering (`price_offered`), and direct marketplace publication (`published`).
  - `server/models/Order.js`: Formulates dual-mode payment tracking (`buyerToSocietyStatus` and `societyToFarmerStatus`) supporting both online bank transfers and verified cash vouchers (`buyerCashVoucher`, `farmerCashVoucher`).
  - `client/src/pages/LandingPage/LandingPage.jsx`: Highlights the platform's core problem-solving thesis: fair MSP benchmarks, cooperative society backing, zero commission, and verified QC grading.

---

## 2. FEATURES & FUNCTIONAL MODULES

### 2.1 Farmer Module
| Feature / Sub-module | Purpose | Implementation Files | Key Functions & Components |
| :--- | :--- | :--- | :--- |
| **Crop Listing Creation** | Enables farmers to create crop offerings with quantity, unit, asking price, category, variety, photos, and pickup coordinates. | `client/src/pages/Farmer/CreateListing.jsx`, `server/controllers/cropListingController.js` | `createListing()`, `validateCreateListing` |
| **Heuristic Price Advisory** | Calculates data-driven recommended price range based on live APMC mandi rates, MSP benchmarks, moisture, quality, and organic status. | `server/controllers/insightController.js`, `server/data/cropBenchmarks.js` | `getPriceRecommendation()`, `getCropBenchmark()` |
| **Procurement Scheduling & Pass** | Receives society procurement appointment passes, viewing drop-off schedule, center location, and verification details. | `client/src/components/farmer/AppointmentPassModal.jsx`, `client/src/pages/Farmer/MyListings.jsx` | `AppointmentPassModal`, `markDelivered()` |
| **Offer Review & Negotiation** | Evaluates society counter-offers when offered price differs from farmer asking price; allows instant acceptance or rejection. | `client/src/pages/Farmer/Offers.jsx`, `server/controllers/cropListingController.js` | `farmerRespondToOffer()` (`accept` / `reject`) |
| **Multilingual AI Assistant** | Voice- and text-driven AI chatbot providing localized agronomic guidance, pest remedies, and market advice with audio playback and auto-growing input. | `client/src/components/farmer/AIChatbot.jsx`, `server/controllers/aiController.js` | `AIChatbot`, `processChat()`, `handleSpeakToggle()`, `scrollToTopAnswer()` |
| **APMC Market Price Explorer** | Real-time and historical search of mandi prices across Indian states, districts, and commodities with 7-day trend indicators. | `client/src/pages/Farmer/MarketPrices.jsx`, `server/controllers/marketPriceController.js` | `getMarketPrices()` |
| **Government Schemes Portal** | Searchable repository of central and state agricultural subsidies, loans, and welfare programs with direct application URLs. | `client/src/pages/Farmer/GovernmentSchemes.jsx`, `server/controllers/schemeController.js` | `getSchemes()`, `getSchemeById()` |
| **Farmer Financial Analytics** | Graphical visualization of revenue, sales volume by crop, listing status breakdowns, and monthly performance. | `client/src/pages/Farmer/FarmerAnalytics.jsx`, `server/controllers/analyticsController.js` | `getFarmerAnalytics()` |

### 2.2 Cooperative Society (PACS) Module
| Feature / Sub-module | Purpose | Implementation Files | Key Functions & Components |
| :--- | :--- | :--- | :--- |
| **Procurement Queue Management** | Manages incoming farmer produce listings, sends formal procurement invitations with appointment slots and reception center details. | `client/src/pages/Society/SocietyDashboard.jsx`, `server/controllers/cropListingController.js` | `getProcurementQueue()`, `sendProcurementRequest()` |
| **QC Laboratory & Inspection** | Digital inspection logging: checks impurities, moisture percentage, physical damage, pest damage, color, and freshness. | `client/src/pages/Society/SocietyQCLab.jsx`, `server/controllers/cropListingController.js` | `inspectCrop()`, `SocietyQCLab` |
| **Quality Grading & Smart Pricing** | Formal grade assignment (Grade A, B, C, Premium) and computation of society procurement offers with automatic marketplace matching. | `client/src/pages/Society/SocietyCropDetail.jsx`, `server/controllers/cropListingController.js` | `gradeAndPriceCrop()`, `sendFinalOffer()` |
| **Direct Marketplace Publishing** | Promotes inspected, graded, and price-agreed produce directly to the active buyer marketplace for immediate procurement. | `server/controllers/cropListingController.js`, `client/src/pages/Society/SocietyDashboard.jsx` | `sendFinalOffer()`, `farmerRespondToOffer()` |
| **Order Dispatch & Logistics** | Accepts buyer orders, assigns transportation details (vehicle number, driver phone, partner company), and marks transit milestones. | `server/controllers/orderController.js`, `client/src/pages/Shared/PaymentsAndDelivery.jsx` | `dispatchOrderDelivery()`, `markOrderDelivered()` |
| **Two-Leg Escrow Settlement** | Confirms receipt of buyer payment (Stage 2) and records disbursement of funds to farmer (Stage 3) via online UTR or cash voucher. | `server/controllers/orderController.js`, `client/src/components/common/ThreePartyPaymentTracker.jsx` | `societyConfirmBuyerPayment()`, `societyPayFarmer()` |

### 2.3 Buyer / Institutional Industry Module
| Feature / Sub-module | Purpose | Implementation Files | Key Functions & Components |
| :--- | :--- | :--- | :--- |
| **B2B Produce Marketplace** | Browses society-verified, QC-inspected crop lots with filters for grade, location, organic certification, and price range. | `client/src/pages/Buyer/Marketplace.jsx`, `client/src/pages/Buyer/CropDetail.jsx` | `getListings()`, `getListingById()` |
| **Society Order Placement** | Interactive modal to place orders directly with the holding society, selecting delivery method (Delivery / Self Pickup) and payment mode. | `client/src/components/buyer/PlaceOrderModal.jsx`, `server/controllers/orderController.js` | `placeOrder()`, `PlaceOrderModal` |
| **Order & Payment Verification** | View orders, track real-time delivery milestones, and view transparent 3-party financial settlement progress. | `client/src/pages/Buyer/MyOrders.jsx`, `client/src/pages/Shared/PaymentsAndDelivery.jsx` | `getBuyerOrders()`, `buyerSendPayment()`, `confirmOrderDelivery()` |
| **Crop Price & Stock Alerts** | Configures automated alert rules (commodity, category, maximum price, preferred district) to receive instant notifications. | `client/src/components/buyer/CropAlertsPanel.jsx`, `server/controllers/cropAlertController.js` | `createCropAlert()`, `getCropAlerts()` |
| **Buyer Analytics** | Tracks expenditure, procurement quantities by commodity category, and active order pipelines. | `client/src/pages/Buyer/BuyerAnalytics.jsx`, `server/controllers/analyticsController.js` | `getBuyerAnalytics()` |
| **Farmer & Society Rating** | Submits star ratings and structured reviews for verified transactions, linked to specific listings. | `client/src/components/shared/RateFarmerModal.jsx`, `server/controllers/reviewController.js` | `createReview()`, `getUserReviews()` |

### 2.4 Administrator Module
| Feature / Sub-module | Purpose | Implementation Files | Key Functions & Components |
| :--- | :--- | :--- | :--- |
| **Platform Dashboard & Stats** | High-level metrics: total users, listings count, completed transactions, active disputes, and system health. | `client/src/pages/Admin/AdminDashboard.jsx`, `server/controllers/adminController.js` | `getSystemStats()` |
| **User Management & Moderation** | Inspects registered users across all roles; activates, suspends, or audits accounts. | `client/src/pages/Admin/UserManagement.jsx`, `server/controllers/adminController.js` | `getUsers()`, `toggleUserStatus()` |
| **Dispute Resolution Engine** | Investigates raised transaction disputes; resolves via buyer refund, fund release, or dismissal. | `client/src/pages/Admin/AdminDisputes.jsx`, `server/controllers/adminController.js` | `getDisputes()`, `resolveDispute()` |
| **Account Appeals Review** | Reviews suspension appeals submitted by blocked users via mobile number verification. | `client/src/pages/Admin/AdminAppeals.jsx`, `server/controllers/appealController.js` | `getAppeals()`, `resolveAppeal()` |
| **System Announcements** | Broadcasts targeted alerts to specific roles (`farmer`, `buyer`, `society`, or `all`) with expiry TTL. | `client/src/pages/Admin/AdminAnnouncements.jsx`, `server/controllers/adminController.js` | `createAnnouncement()`, `getAdminAnnouncements()` |
| **Government Schemes Admin** | Complete CRUD operations for central and state agricultural welfare schemes. | `client/src/pages/Admin/AdminSchemes.jsx`, `server/controllers/adminController.js` | `getAdminSchemes()`, `createScheme()`, `updateScheme()` |

### 2.5 Cross-Cutting & Public Modules
| Feature / Sub-module | Purpose | Implementation Files | Key Functions & Components |
| :--- | :--- | :--- | :--- |
| **Public Order Tracking** | Tracking portal for logistics shipments without requiring active account login. | `client/src/pages/Public/TrackOrder.jsx`, `server/controllers/orderController.js` | `getOrderForTracking()` (`/track/:id`) |
| **Real-time Chat & Messaging** | Ephemeral, TTL-indexed WebSocket chat between transaction parties with delivery receipts and read statuses. | `client/src/pages/ChatPage.jsx`, `server/config/socket.js`, `server/controllers/chatController.js` | `configureSocket()`, `accessChat()`, `getChatMessages()` |
| **Automated Cron Jobs** | Daily midnight synchronization of APMC mandi prices from data.gov.in and scheduled purging of empty chat rooms. | `server/cron.js`, `server/services/marketPriceSync.js` | `initCronJobs()`, `syncMarketPrices()` |

---

## 3. SYSTEM ARCHITECTURE

### 3.1 Architectural Style
KrushiBazaar follows a **Decoupled Client-Server (RESTful + Event-Driven WebSocket) Architecture**:
- **Client Tier**: Single Page Application (SPA) built using React 19 and Vite 8, featuring role-based route guards and client-side lazy-loaded chunking.
- **Application Tier**: Node.js runtime executing Express.js 5 with modularized MVC (Model-View-Controller) separation:
  - Controllers encapsulate business rules, algorithmic heuristics, and external API calls.
  - Middlewares enforce JWT validation, role-based access control (RBAC), express-validator schemas, rate limiting, and NoSQL sanitization.
  - Event layer via Socket.IO handles bi-directional messaging, live procurement updates, and real-time order notifications.
- **Data Tier**: MongoDB document database interfaced via Mongoose 9 ODM with custom indexing (2dsphere for geospatial farm lookups, compound indexes for querying, and TTL indexes for message lifecycle).
- **External Integration Tier**:
  - Google Gemini API (`@google/generative-ai`) for generative AI agronomic advisory.
  - Open Government Data Platform India (`api.data.gov.in` / Agmarknet) for APMC mandi rates.
  - Nodemailer (SMTP / Gmail) for Email OTP verification.
  - Leaflet / OpenStreetMap for spatial pickup coordinates visualization.

### 3.2 System Architecture Diagram
```mermaid
graph TD
    subgraph Client_Tier [Client Tier - React 19 + Vite]
        FarmerApp[Farmer Portal / Voice STT-TTS]
        SocietyApp[Society QC Lab & Operations]
        BuyerApp[Buyer Marketplace & Order Tracker]
        AdminApp[Admin Governance & Disputes]
        PublicApp[Public Market Prices & Order Tracking]
    end

    subgraph Gateway_Security [Security & Middleware Layer]
        CORS[CORS Whitelist]
        Helmet[Helmet Security Headers]
        RateLimiter[Express Rate Limiter]
        Sanitizer[Mongo Sanitize & HPP]
        JWTAuth[JWT & RBAC Middleware]
        InputVal[Express Validator Schemas]
    end

    subgraph Application_Tier [Application Tier - Express.js 5 & Node.js]
        AuthCtrl[Auth Controller]
        CropCtrl[Crop Listing & QC Controller]
        OrderCtrl[Order & 3-Party Payment Controller]
        InsightCtrl[Heuristic Pricing Engine]
        AICtrl[Gemini AI Controller]
        MarketCtrl[Market Price & Sync Service]
        ChatCtrl[Chat & Message Service]
        AdminCtrl[Admin & Dispute Controller]
        CronService[Node-Cron Scheduler]
        SocketServer[Socket.IO Server Engine]
    end

    subgraph External_Services [Third-Party & Cloud APIs]
        GeminiAPI[Google Gemini Generative AI]
        DataGov[data.gov.in - Agmarknet APMC API]
        Nodemailer[Gmail SMTP Email OTP]
        OSM[OpenStreetMap / Leaflet CDN]
    end

    subgraph Data_Tier [Data Tier - MongoDB Database]
        UsersCol[(Users & Profiles)]
        CropsCol[(CropListings & QC Records)]
        OrdersCol[(Orders & Payment Pipelines)]
        PricesCol[(MarketPrices APMC Cache)]
        ChatsCol[(Chats & TTL Messages)]
        AuditCol[(Reviews, Disputes, Schemes)]
    end

    FarmerApp --> Gateway_Security
    SocietyApp --> Gateway_Security
    BuyerApp --> Gateway_Security
    AdminApp --> Gateway_Security
    PublicApp --> Gateway_Security

    FarmerApp <-->|WebSockets| SocketServer
    SocietyApp <-->|WebSockets| SocketServer
    BuyerApp <-->|WebSockets| SocketServer

    Gateway_Security --> Application_Tier

    AICtrl <--> GeminiAPI
    MarketCtrl <--> DataGov
    CronService --> MarketCtrl
    AuthCtrl <--> Nodemailer
    FarmerApp <--> OSM

    Application_Tier <--> Data_Tier
```

### 3.3 Data Flow Diagram: Crop Lifecycle from Farm to Institutional Sale
```mermaid
sequenceDiagram
    autonumber
    actor Farmer as Farmer
    actor Society as Cooperative Society
    actor Buyer as Buyer / Agro-Industry
    participant Server as KrushiBazaar API
    participant DB as MongoDB
    participant AI as Gemini & Pricing Engine

    Farmer->>Server: POST /api/listings (Quantity, Asking Price, Pickup Location)
    Server->>AI: Fetch MSP benchmark & Mandi Avg (Quality/Moisture adjusted)
    AI-->>Farmer: Return Suggested Price Range & Context
    Server->>DB: Save CropListing (Status: 'listed')
    
    Society->>Server: PUT /api/listings/:id/society-request (Appointment Slot, Reception Yard)
    Server->>DB: Update Status: 'society_requested'
    Server-->>Farmer: Real-time Socket Event & Notification (Appointment Pass)

    Farmer->>Society: Physical Produce Delivery at Mandi Reception Yard
    Farmer->>Server: PUT /api/listings/:id/mark-delivered
    Server->>DB: Update Status: 'farmer_delivered'

    Society->>Server: PUT /api/listings/:id/inspect (Log Impurities, Moisture %, Defects)
    Server->>DB: Update Status: 'inspected'

    Society->>Server: PUT /api/listings/:id/grade (Assign Grade A/B/C/Premium)
    Server->>DB: Update Status: 'graded'

    Society->>Server: PUT /api/listings/:id/send-offer (Final Price Breakdown)
    alt Society Price >= Farmer Asking Price
        Server->>DB: Auto-accept & Publish Directly to Marketplace (Status: 'published')
    else Society Price < Farmer Asking Price
        Server->>DB: Status: 'price_offered'
        Farmer->>Server: PUT /api/listings/:id/respond-offer (Action: 'accept')
        Server->>DB: Status: 'published'
    end

    Buyer->>Server: POST /api/orders (Order Quantity, Delivery Method)
    Server->>DB: Create Order (Status: 'placed')

    Buyer->>Server: PUT /api/orders/:id/payment/buyer-send (UTR or Cash Voucher)
    Server->>DB: Order Leg 1 Sent (Status: 'buyer_payment_sent')
    Society->>Server: PUT /api/orders/:id/payment/society-confirm-receipt
    Server->>DB: Order Leg 1 Received (Status: 'buyer_paid_society')

    Society->>Server: PUT /api/orders/:id/delivery/dispatch (Vehicle Number, Driver Phone)
    Server->>DB: Order In Transit (Status: 'in_transit')
    Society->>Server: PUT /api/orders/:id/delivery/deliver
    Buyer->>Server: PUT /api/orders/:id/delivery/confirm (Status: 'delivery_confirmed')

    Society->>Server: PUT /api/orders/:id/payment/society-pay-farmer (DBT Ref / Voucher)
    Server->>DB: Order Leg 2 Sent (Status: 'society_paid_farmer')
    Farmer->>Server: PUT /api/orders/:id/payment/farmer-confirm-receipt
    Server->>DB: Order Leg 2 Received (Status: 'completed')
```

### 3.4 Use-Case Diagram
```mermaid
graph LR
    subgraph Actors
        F((Farmer))
        S((Society))
        B((Buyer))
        A((Admin))
        P((Public User))
    end

    subgraph Use_Cases [KrushiBazaar Use Cases]
        UC1[Create Produce Listing]
        UC2[Query Vernacular AI Assistant]
        UC3[Inspect & Grade Produce in QC Lab]
        UC4[Publish Graded Produce to Marketplace]
        UC5[Browse Certified Marketplace]
        UC6[Place Bulk Crop Order]
        UC7[Execute 3-Party Payment Tracking]
        UC8[Dispatch & Track Delivery]
        UC9[Public Order Tracking]
        UC10[Resolve Disputes & Moderate Platform]
    end

    F --> UC1
    F --> UC2
    F --> UC7

    S --> UC3
    S --> UC4
    S --> UC7
    S --> UC8

    B --> UC5
    B --> UC6
    B --> UC7
    B --> UC8

    P --> UC9
    A --> UC10
```

---

## 4. TOOLS, FRAMEWORKS & TECHNOLOGIES

This section details all tools, frameworks, libraries, protocols, and developer technologies used to construct KrushiBazaar.

### 4.1 Programming Languages & Web Standards
- **JavaScript (ECMAScript 2022+ / ES Modules)**: Used across the entire stack (`"type": "module"` in both client and server), enabling native `import`/`export` syntax, asynchronous promises, and async/await paradigms.
- **HTML5**: Semantic document structuring, form controls, audio elements, and meta configurations for mobile responsiveness.
- **Vanilla CSS3 & CSS Custom Properties**: Tailored styling architecture using modern CSS variables, glassmorphic backdrop filters, flexbox, CSS Grid layouts, and custom keyframe micro-animations without heavy utility dependencies.
- **JSON (JavaScript Object Notation)**: Native payload serialization for REST API communications and database documents.

### 4.2 Frontend Frameworks, UI Architecture & Client Libraries
Exact versions read from [`client/package.json`](file:///c:/Users/USER/Desktop/Projects/KrushiBazaar/client/package.json):
| Framework / Library | Exact Version | Role & Technical Purpose |
| :--- | :--- | :--- |
| **React** | `^19.2.7` | Component-based reactive UI framework with dynamic DOM rendering, custom hooks, and concurrent features. |
| **React DOM** | `^19.2.7` | DOM renderer for React, including `createPortal` for rendering popups directly to `document.body`. |
| **React Router DOM** | `^7.18.0` | Declarative client-side routing, protected route wrappers, role guards, and dynamic lazy-loading with `React.Suspense`. |
| **Recharts** | `^3.10.1` | Composable SVG charting library for interactive analytics dashboards (AreaChart, BarChart, PieChart). |
| **Axios** | `^1.18.1` | Promise-based HTTP client configured with base URLs and response interceptors for global JWT handling and auto-logout on 401. |
| **Socket.IO Client** | `^4.8.3` | Client-side WebSocket engine providing persistent bi-directional communication, delivery receipts, and chat status sync. |
| **React Markdown** | `^10.1.0` | Markdown parser for rendering structured, rich-text output generated by the Gemini AI chatbot. |
| **Leaflet** *(via CDN)* | `1.9.4` | Interactive mobile-friendly map library rendering OpenStreetMap tiles for geospatial pickup visualization. |
| **Vite** *(dev)* | `^8.1.0` | Next-generation frontend build tool and dev server featuring native ES modules and instant Hot Module Replacement (HMR). |
| **@vitejs/plugin-react** *(dev)* | `^6.0.2` | Official Vite plugin integrating Babel/Fast Refresh for React components. |
| **Oxlint** *(dev)* | `^1.69.0` | High-performance Rust-based linter for static code analysis and code hygiene. |

### 4.3 Backend Frameworks, Runtime & Server Libraries
Exact versions read from [`server/package.json`](file:///c:/Users/USER/Desktop/Projects/KrushiBazaar/server/package.json):
| Framework / Library | Exact Version | Role & Technical Purpose |
| :--- | :--- | :--- |
| **Node.js** | `>= 18.0.0` | Non-blocking, event-driven JavaScript runtime executing server processes. |
| **Express.js** | `^5.2.1` | Fast, unopinionated REST API framework handling route matching, controller dispatch, and middleware pipelines. |
| **Mongoose** | `^9.7.2` | Object Document Mapping (ODM) for MongoDB with schema validation, lifecycle pre/post hooks, and index definitions. |
| **Socket.IO** | `^4.8.3` | Real-time WebSocket server engine mounted on Node's native HTTP server with JWT handshake authentication. |
| **Node-Cron** | `^4.5.0` | Task scheduler executing background cron jobs (daily midnight mandi sync and chat retention purges). |
| **Nodemailer** | `^9.0.3` | SMTP client utility for generating and dispatching 6-digit email verification OTPs. |
| **Morgan** | `^1.11.0` | HTTP request logging middleware (concise colored output in dev, combined format in production). |
| **Dotenv** | `^17.4.2` | Environment configuration manager loading `.env` variables into `process.env`. |
| **Express Async Handler** | `^1.2.0` | Wrapper for async Express route handlers, forwarding unhandled rejections directly to the global error middleware. |
| **Nodemon** *(dev)* | `^3.1.14` | Process supervisor automatically restarting the Node.js server upon file modifications. |

### 4.4 Security, Authentication & Sanitization Libraries
| Library / Technique | Exact Version | Role & Technical Purpose |
| :--- | :--- | :--- |
| **jsonwebtoken** | `^9.0.3` | Issues and verifies stateless HMAC SHA-256 Bearer tokens with 30-day expiration. |
| **bcryptjs** | `^3.0.3` | Cryptographic password hashing using salted bcrypt with a work factor of 12. |
| **express-validator** | `^7.3.2` | Declarative request validation chains checking regex patterns, string lengths, and MongoDB ObjectIds. |
| **helmet** | `^8.3.0` | HTTP response header hardening (CSP, HSTS, cross-origin resource policy, sniffing guards). |
| **cors** | `^2.8.6` | Cross-Origin Resource Sharing middleware restricting API access to verified client URLs. |
| **express-rate-limit** | `^8.6.0` | IP-based rate limiting mitigating DDoS (1,000 req/15min) and credential brute-forcing (30 req/15min). |
| **express-mongo-sanitize** | `^2.2.0` | In-place recursive sanitization stripping `$` and `.` characters from request payloads to prevent NoSQL injection. |
| **hpp** | `^0.2.3` | Defense against HTTP Parameter Pollution attacks by sanitizing repeated query parameters. |

### 4.5 Artificial Intelligence, External APIs & Cloud Services
| Service / API | Integration File | Role & Technical Purpose |
| :--- | :--- | :--- |
| **Google Gemini Generative AI** (`@google/generative-ai` v0.24.1) | `server/controllers/aiController.js` | Multimodal Generative AI (`gemini-3.5-flash-lite` / `gemini-1.5-flash`) executing multilingual agricultural guidance and vision diagnosis. |
| **Open Government Data Platform India** (`data.gov.in` / Agmarknet) | `server/services/agmarknetService.js`, `server/services/marketPriceSync.js` | REST endpoint (`resource/9ef84268-d588-465a-a308-a864a43d0070`) supplying daily wholesale APMC mandi prices. |
| **Web Speech API (STT & TTS)** | `client/src/components/farmer/AIChatbot.jsx` | Native browser API providing real-time voice dictation (`webkitSpeechRecognition`) and text-to-speech audio synthesis (`speechSynthesis`). |
| **Google Translate Element API** | `client/index.html`, `client/src/components/common/LanguageSwitcher.jsx` | Automated client-side DOM translation across 10 Indian vernacular languages. |
| **Gmail SMTP Server** | `server/services/emailService.js` | Outbound mail transport for user email verification and password resets. |
| **OpenStreetMap Tile Server** | `client/index.html` (via Leaflet) | Public cartographic map tiles for farmer farm coordinates. |

### 4.6 Developer Tools, Version Control & DevOps
- **Visual Studio Code**: Primary IDE with Antigravity AI pair programming.
- **Git & GitHub**: Distributed version control system tracking multi-branch development and commits.
- **MongoDB Compass**: Local and remote GUI tool for database inspection, schema analysis, and query optimization.
- **Postman / Thunder Client**: API design and endpoint verification tool for testing headers, tokens, and payloads.
- **Vercel CLI & Configuration (`vercel.json`)**: Static SPA rewrite rules ensuring HTML5 pushState routing redirects properly to `index.html`.
- **npm (Node Package Manager)**: Package dependency resolution and script execution engine.

---

## 5. DATABASE DESIGN

The database is built on MongoDB using Mongoose 9 ODM with **19 active collections** (all warehouse storage models and QR verification records have been decommissioned).

### 5.1 Collection Schemas
```
1. User
   - _id: ObjectId
   - krushiId: String (unique identifier, e.g., FAR3937876, BUY3126226, SOC1234567)
   - name: String
   - companyName: String
   - profileImage: String
   - mobileNumber: String (indexed, validation: /^[6-9]\d{9}$/)
   - email: String (unique, validation: /^\S+@\S+\.\S+$/)
   - password: String (select: false, bcrypt hashed)
   - role: String (enum: ['farmer', 'buyer', 'admin', 'society'])
   - state, district, taluka, village, businessAddress, pinCode: String
   - registrationDetails: Object (societyRegNo, gstNumber, tradeLicenseNo, industryType, societyType, establishmentYear, designation)
   - isPhoneVerified: Boolean (default: false)
   - isActive: Boolean (default: true)
   - otp, otpExpiry, refreshToken, fcmToken: String / Date
   - preferences: { pushNotifications: Boolean, emailUpdates: Boolean }
   - timestamps: createdAt, updatedAt

2. FarmerProfile
   - _id: ObjectId
   - userId: ObjectId -> ref User (unique)
   - fullName: String
   - address: { fullAddress, state, district, taluka, village, pincode }
   - farmLocation: { type: 'Point', coordinates: [Number] } (2dsphere index)
   - farmSize: { value: Number, unit: enum ['Acre', 'Hectare', 'Guntha'] }
   - mainCrops: [String]
   - marketWatchlist: [String]
   - aadhaarNumber, aadhaarVerified: String, Boolean
   - bankDetails: { accountNumber, ifscCode, bankName, accountHolderName, upiId }
   - rating: { average: Number, count: Number }
   - totalListings, totalSales, totalRevenue: Number
   - preferredLanguage: String (enum: ['en', 'hi', 'mr'])

3. BuyerProfile
   - _id: ObjectId
   - userId: ObjectId -> ref User (unique)
   - fullName, companyName: String
   - buyerType: String (enum: ['Agent', 'Trader', 'Wholesaler', 'Retailer', 'Individual', 'Industry'])
   - address: { fullAddress, state, district, taluka, pincode }
   - gstNumber, businessLicense: String
   - rating: { average: Number, count: Number }
   - savedFarmers: [ObjectId -> ref FarmerProfile]
   - savedListings: [ObjectId -> ref CropListing]
   - cropAlerts: [{ cropName, cropCategory, maxDistance, maxPrice, state, district, isActive }]
   - totalPurchases, totalSpending: Number
   - preferredLanguage: String (enum: ['en', 'hi', 'mr'])

4. CropListing
   - _id: ObjectId
   - farmerId: ObjectId -> ref FarmerProfile
   - userId: ObjectId -> ref User
   - cropName, cropCategory, cropVariety, description: String
   - quantity: Number
   - unit: String (enum: ['Kg', 'Quintal', 'Ton', 'Dozen', 'Piece'])
   - askingPrice, expectedPrice, minimumPrice: Number
   - qualityGrade: String (enum: ['A', 'B', 'C', 'Premium', 'Rejected', 'Grade A', 'Grade B', 'Grade C'])
   - isOrganic: Boolean
   - moisturePercentage: Number
   - harvestDate: Date
   - shelfLife: String
   - pickupLocation: { fullAddress, state, district, taluka, village, pincode, coordinates: [Number] }
   - images, videos: [String]
   - contactNumber, whatsappNumber: String
   - societyId: ObjectId -> ref User
   - inspectionDetails: { appointmentDate, appointmentTime, inspectionId, procurementId, inspectorName, receivedQty, acceptedQty, rejectedQty, size, color, freshness, damage, impurities, moisture, remarks, inspectedAt }
   - status: String (enum: ['listed', 'society_requested', 'farmer_delivered', 'inspected', 'graded', 'price_offered', 'farmer_rejected_price', 'farmer_accepted_price', 'published', 'sold', 'expired', 'archived', 'paused', 'rejected'])
   - priceBreakdown: { baseRate, gradePremium, finalSuggestedPrice, justificationText }
   - viewCount, offerCount: Number

5. Order
   - _id: ObjectId
   - buyerId: ObjectId -> ref User
   - societyId: ObjectId -> ref User
   - cropListingId: ObjectId -> ref CropListing
   - farmerUserId: ObjectId -> ref User
   - quantity: Number
   - unit: String
   - totalPrice: Number
   - deliveryType: String (enum: ['Delivery', 'Self Pickup'])
   - deliveryAddress, state, district, taluka, pincode: String
   - preferredDeliveryDate: Date
   - receiverName, receiverMobile, specialInstructions, paymentMethod: String
   - status: String (enum: ['placed', 'society_accepted', 'transport_assigned', 'in_transit', 'delivered', 'buyer_payment_sent', 'buyer_paid_society', 'society_paid_farmer', 'completed', 'rejected', 'cancelled'])
   - transportationDetails: { partnerName, vehicleNumber, driverContact, estimatedDelivery }
   - deliveryDetails: { shippingRef, deliveryStatus, dispatchDate, expectedDeliveryDate, actualDeliveryDate, confirmedByBuyerAt, issueDetails, events: [...] }
   - paymentDetails: { buyerPaymentMode, farmerPaymentMode, buyerCashVoucher, farmerCashVoucher, cashHandoverPin, buyerToSocietyStatus, buyerPaymentRef, buyerPaymentNotes, buyerPaymentSentAt, buyerToSocietyConfirmedAt, societyToFarmerStatus, farmerPaymentRef, farmerPaymentNotes, societyPaymentSentAt, farmerConfirmedAt, overallPaymentStatus }

6. MarketPrice
   - _id: ObjectId
   - cropName, cropCategory, variety: String
   - minPrice, maxPrice, avgPrice, modalPrice: Number (INR/Quintal)
   - marketName, marketCode, state, district, taluka: String
   - priceDate: Date
   - priceChange, priceChangePercent: Number
   - trend: String (enum: ['up', 'down', 'stable'])
   - source: String (default: 'agmarknet')
   - indexes: ({ cropName: 1, marketName: 1, priceDate: -1 }), ({ state: 1, district: 1 }), text index on cropName, marketName

7. Chat
   - _id: ObjectId
   - participants: [{ userId: ObjectId -> ref User, role: String }]
   - listingId: ObjectId -> ref CropListing
   - lastMessage: { text, senderId, timestamp }
   - status: String (enum: ['active', 'archived'])

8. Message
   - _id: ObjectId
   - chatId: ObjectId -> ref Chat
   - senderId: ObjectId -> ref User
   - text: String (1 to 2000 chars)
   - isRead: Boolean
   - status: String (enum: ['sent', 'delivered', 'seen'])
   - seenAt: Date
   - expiresAt: Date (TTL Index: expiresAfterSeconds: 0)

9. Offer
   - _id: ObjectId
   - listingId: ObjectId -> ref CropListing
   - buyerId: ObjectId -> ref BuyerProfile
   - farmerId: ObjectId -> ref FarmerProfile
   - offeredPrice, quantity: Number
   - message: String
   - status: String (enum: ['pending', 'accepted', 'rejected', 'withdrawn'])

10. Transaction
    - _id: ObjectId
    - listingId: ObjectId -> ref CropListing
    - buyerId: ObjectId -> ref BuyerProfile
    - farmerId: ObjectId -> ref FarmerProfile
    - offerId: ObjectId -> ref Offer
    - finalPrice, quantity, totalAmount: Number
    - status: String (enum: ['completed', 'cancelled'])
    - dealDate: Date

11. Dispute
    - _id: ObjectId
    - transaction: ObjectId -> ref Transaction
    - raisedBy, against: ObjectId -> ref User
    - reason: String
    - status: String (enum: ['pending', 'investigating', 'resolved_refunded', 'resolved_released', 'dismissed'])
    - adminNotes: String

12. Review
    - _id: ObjectId
    - reviewerId: ObjectId -> ref User
    - revieweeId: ObjectId -> ref User
    - listingId: ObjectId -> ref CropListing
    - rating: Number (1 to 5)
    - comment: String
    - reviewerRole: String (enum: ['farmer', 'buyer', 'society'])
    - index: compound unique ({ reviewerId: 1, revieweeId: 1, listingId: 1 })

13. Scheme
    - _id: ObjectId
    - title, description: String
    - category: String (enum: ['Central Government', 'State Government', 'Subsidy', 'Loan', 'Training'])
    - eligibility, benefits, applicationLink: String
    - isActive: Boolean

14. CropAlert
    - _id: ObjectId
    - buyerId: ObjectId -> ref User
    - cropCategory, cropName, state, district: String
    - maxPrice: Number
    - isActive: Boolean

15. Notification
    - _id: ObjectId
    - userId: ObjectId -> ref User
    - type: String (enum: ['offer', 'message', 'alert', 'system', 'review', 'payment'])
    - title, message, link: String
    - isRead: Boolean

16. SupportTicket
    - _id: ObjectId
    - user: ObjectId -> ref User
    - subject, message: String
    - status: String (enum: ['Open', 'Resolved'])

17. Announcement
    - _id: ObjectId
    - title, message: String
    - targetRole: String (enum: ['all', 'farmer', 'buyer', 'society', 'industry'])
    - type: String (enum: ['info', 'warning', 'success', 'error'])
    - createdBy: ObjectId -> ref User
    - expiresAt: Date (TTL index: expires: 0)

18. Appeal
    - _id: ObjectId
    - mobileNumber, message: String
    - status: String (enum: ['pending', 'resolved'])

19. OTP
    - _id: ObjectId
    - email, otp: String
    - attempts: Number (default: 0)
    - createdAt: Date (TTL index: expires: 600 - 10 minutes)
```

### 5.2 Entity-Relationship (ER) Diagram
```mermaid
erDiagram
    USER ||--o| FARMER_PROFILE : "has profile"
    USER ||--o| BUYER_PROFILE : "has profile"
    USER ||--o{ CROP_LISTING : "creates (as Farmer)"
    USER ||--o{ CROP_LISTING : "inspects & grades (as Society)"
    USER ||--o{ ORDER : "places (as Buyer)"
    USER ||--o{ ORDER : "fulfills (as Society)"
    USER ||--o{ CHAT : "participates in"
    USER ||--o{ MESSAGE : "sends"
    USER ||--o{ NOTIFICATION : "receives"
    USER ||--o{ REVIEW : "writes/receives"
    USER ||--o{ DISPUTE : "raises/faces"

    CROP_LISTING ||--o{ ORDER : "purchased via"
    CROP_LISTING ||--o{ OFFER : "receives"
    CROP_LISTING ||--o{ REVIEW : "reviewed under"
    
    OFFER ||--o| TRANSACTION : "concludes in"
    TRANSACTION ||--o{ DISPUTE : "disputed by"
    
    CHAT ||--o{ MESSAGE : "contains"
    BUYER_PROFILE ||--o{ CROP_ALERT : "configures"
```

---

## 6. API / BACKEND DETAILS

All active endpoints cataloged from the 18 route files registered in `server/server.js`:

| Method | Endpoint Route | Purpose | Auth / Role Required | Input / Request Body | Response Summary |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/send-otp` | Sends email verification OTP | Public (Rate limited) | `{ email }` | `{ success: true, message }` |
| **POST** | `/api/auth/resend-otp` | Resends verification OTP | Public (Rate limited) | `{ email }` | `{ success: true, message }` |
| **POST** | `/api/auth/verify-otp` | Validates submitted OTP | Public (Rate limited) | `{ email, otp }` | `{ success: true, message }` |
| **POST** | `/api/auth/register` | Registers new stakeholder | Public (Rate limited) | User schema payload | `{ _id, name, email, token, role }` |
| **POST** | `/api/auth/login` | Authenticates via email/mobile | Public (Rate limited) | `{ loginId, password }` | `{ _id, name, token, role, krushiId }` |
| **POST** | `/api/auth/forgot-password` | Initiates password reset | Public (Rate limited) | `{ email }` | `{ message: "OTP sent" }` |
| **POST** | `/api/auth/verify-reset-otp`| Confirms reset OTP | Public (Rate limited) | `{ email, otp }` | `{ success: true }` |
| **POST** | `/api/auth/reset-password` | Sets new password via token | Public (Rate limited) | `{ email, otp, newPassword }` | `{ message: "Password reset successful" }` |
| **PUT** | `/api/auth/profile` | Updates personal/business details | Private (Any role) | Profile update fields | Updated user document |
| **PUT** | `/api/auth/preferences` | Updates email/push preferences | Private (Any role) | `{ pushNotifications, emailUpdates }` | Updated preferences |
| **PUT** | `/api/auth/update-password`| Changes authenticated password | Private (Any role) | `{ currentPassword, newPassword }` | `{ message: "Password updated" }` |
| **GET** | `/api/listings` | Queries published marketplace lots | Public | Query: `category, district, grade` | `[ CropListing ]` (published only) |
| **POST** | `/api/listings` | Creates initial farmer crop lot | Private (Farmer) | `CropListing` creation payload | Created `CropListing` document |
| **GET** | `/api/listings/my/listings` | Retrieves logged-in farmer lots | Private (Farmer) | Query: `status, tab` | `[ CropListing ]` |
| **GET** | `/api/listings/:id` | Detailed view of a crop lot | Public | Param: `:id` | Populated `CropListing` |
| **PUT** | `/api/listings/:id` | Modifies crop details | Private (Farmer owner) | Edit crop fields | Updated `CropListing` |
| **DELETE**| `/api/listings/:id` | Deletes unprocured listing | Private (Farmer owner) | Param: `:id` | `{ message: "Listing removed" }` |
| **GET** | `/api/listings/procurement/queue` | Lists lots pending inspection | Private (Society) | None | `[ CropListing ]` (all pipeline states) |
| **PUT** | `/api/listings/:id/society-request`| Sends procurement invitation | Private (Society) | `{ appointmentDate, appointmentTime }` | Updated `CropListing` (`society_requested`) |
| **PUT** | `/api/listings/:id/mark-delivered` | Confirms delivery at reception | Private (Farmer owner) | Param: `:id` | Updated `CropListing` (`farmer_delivered`) |
| **PUT** | `/api/listings/:id/inspect` | Records QC inspection metrics | Private (Society) | Impurities, moisture, defects | Updated `CropListing` (`inspected`) |
| **PUT** | `/api/listings/:id/grade` | Assigns grade (A/B/C/Premium) | Private (Society) | `{ qualityGrade }` | Updated `CropListing` (`graded`) |
| **PUT** | `/api/listings/:id/send-offer` | Formulates procurement price | Private (Society) | `{ offeredPrice, priceBreakdown }` | Updated `CropListing` & auto-publish logic |
| **PUT** | `/api/listings/:id/respond-offer` | Farmer accepts/rejects offer | Private (Farmer owner) | `{ action: 'accept' / 'reject' }` | Updated `CropListing` (published if accept) |
| **POST** | `/api/orders` | Places bulk order to society | Private (Buyer, Industry) | `{ cropListingId, quantity, deliveryType }`| Created `Order` (`placed`) |
| **GET** | `/api/orders/buyer` | Retrieves orders placed by buyer | Private (Buyer) | None | `[ Order ]` with tracker state |
| **GET** | `/api/orders/society` | Retrieves orders handled by society | Private (Society) | None | `[ Order ]` with logistics details |
| **GET** | `/api/orders/farmer` | Retrieves farmer sales records | Private (Farmer) | None | `[ Order ]` relevant to farmer crops |
| **GET** | `/api/orders/portal` | Consolidated multi-role orders | Private (Any role) | None | Role-tailored `[ Order ]` list |
| **GET** | `/api/orders/:id/details` | Comprehensive order audit view | Private (Order parties) | Param: `:id` | Full populated order document |
| **PUT** | `/api/orders/:id/status` | Updates order state / transit | Private (Society) | `{ status }` | Updated `Order` |
| **PUT** | `/api/orders/:id/delivery/dispatch`| Marks order dispatched | Private (Society, Admin) | `{ shippingRef, vehicleNumber }` | Updated `Order` (`in_transit`) |
| **PUT** | `/api/orders/:id/delivery/deliver` | Marks order delivered to site | Private (Society, Admin) | Param: `:id` | Updated `Order` (`delivered`) |
| **PUT** | `/api/orders/:id/delivery/confirm` | Confirms receipt by buyer | Private (Buyer, Industry) | Param: `:id` | Updated `Order` (`delivery_confirmed`) |
| **PUT** | `/api/orders/:id/delivery/report-issue`| Flags transit damage/shortage | Private (Order parties) | `{ issueType, description }` | Updated `Order` (`issue_reported`) |
| **PUT** | `/api/orders/:id/payment/buyer-send` | Records buyer payment to society | Private (Buyer, Industry) | `{ paymentMode, paymentRef/voucher }` | Leg 1 status: `'sent'` |
| **PUT** | `/api/orders/:id/payment/society-confirm-receipt`| Society confirms receipt | Private (Society) | `{ societyReceiptNotes }` | Leg 1 status: `'received'` |
| **PUT** | `/api/orders/:id/payment/society-pay-farmer` | Society transfers to farmer | Private (Society) | `{ paymentMode, paymentRef/voucher }` | Leg 2 status: `'sent'` |
| **PUT** | `/api/orders/:id/payment/farmer-confirm-receipt` | Farmer verifies funds receipt | Private (Farmer) | None | Leg 2 status: `'received'`, order `'completed'` |
| **GET** | `/api/orders/:id/payment-pipeline`| Reads 5-stage payment state | Private (Order parties) | Param: `:id` | Pipeline progress & verification flags |
| **GET** | `/api/orders/:id/track` | Public delivery milestone check | Public | Param: `:id` | Non-sensitive delivery events & status |
| **GET** | `/api/market-prices` | Queries APMC mandi benchmarks | Public | Query: `cropName, state, district` | `[ MarketPrice ]` |
| **POST** | `/api/ai/chat` | Multimodal agronomic chat | Private (Any role) | `{ message, history, language, image }` | `{ reply: "Markdown text" }` |
| **GET** | `/api/insights/price-recommendation`| AI pricing advisory calculator | Private (Farmer) | Query: `cropName, grade, moisture, organic`| Heuristic breakdown & recommended rate |
| **GET** | `/api/insights/dashboard` | Trend alerts & demand insights | Private (Farmer) | None | Market trends, demand alerts, watchlists |
| **POST** | `/api/insights/watchlist` | Toggles tracked crops | Private (Farmer) | `{ cropName }` | Updated watchlist array |
| **GET** | `/api/analytics/farmer` | Farmer metrics & revenue charts | Private (Farmer) | None | Revenue, volume, status distributions |
| **GET** | `/api/analytics/buyer` | Buyer volume & spending charts | Private (Buyer) | None | Spending trends, category breakdown |
| **GET** | `/api/analytics/society` | Society warehouse & trade stats | Private (Society) | None | Turnover, throughput, QC passes |
| **POST** | `/api/crop-alerts` | Creates buyer automated alert | Private (Buyer) | `{ cropCategory, cropName, maxPrice }` | Created `CropAlert` |
| **GET** | `/api/crop-alerts` | Lists buyer alerts | Private (Buyer) | None | `[ CropAlert ]` |
| **DELETE**| `/api/crop-alerts/:id` | Deletes alert rule | Private (Buyer) | Param: `:id` | `{ message: "Alert removed" }` |
| **GET** | `/api/saved-listings` | Gets bookmarked listings | Private (Buyer) | None | `[ CropListing ]` |
| **POST** | `/api/saved-listings/:id/toggle` | Toggles bookmark on listing | Private (Buyer) | Param: `:id` | `{ saved: Boolean }` |
| **POST** | `/api/offers` | Submits buyer bid on listing | Private (Buyer) | `{ listingId, offeredPrice, quantity }` | Created `Offer` |
| **GET** | `/api/offers/buyer` | Lists buyer submitted bids | Private (Buyer) | None | `[ Offer ]` |
| **GET** | `/api/offers/farmer` | Lists bids received by farmer | Private (Farmer) | None | `[ Offer ]` |
| **PUT** | `/api/offers/:id/respond` | Farmer accepts/rejects bid | Private (Farmer) | `{ status: 'accepted'/'rejected' }` | Updated `Offer` & auto Transaction |
| **GET** | `/api/offers/transactions` | Lists completed transactions | Private (Farmer, Buyer) | None | `[ Transaction ]` |
| **POST** | `/api/reviews` | Posts rating & review | Private (Any role) | `{ revieweeId, listingId, rating, comment }` | Created `Review` |
| **GET** | `/api/reviews/user/:userId` | Retrieves reviews for a profile | Public | Param: `:userId` | `[ Review ]` with enriched profiles |
| **GET** | `/api/schemes` | Lists government schemes | Public | Query: `category` | `[ Scheme ]` |
| **GET** | `/api/schemes/:id` | View specific scheme details | Public | Param: `:id` | `Scheme` document |
| **GET** | `/api/notifications` | Retrieves user notifications | Private (Any role) | None | `[ Notification ]` |
| **PUT** | `/api/notifications/:id/read` | Marks notification as read | Private (Any role) | Param: `:id` | `{ success: true }` |
| **PUT** | `/api/notifications/read-all`| Marks all notifications read | Private (Any role) | None | `{ success: true }` |
| **GET** | `/api/chat` | Lists active conversations | Private (Any role) | None | `[ Chat ]` with participant info |
| **POST** | `/api/chat` | Accesses or initiates chat room | Private (Any role) | `{ userId, listingId }` | `Chat` document |
| **GET** | `/api/chat/:id/messages` | Retrieves messages for chat | Private (Any role) | Param: `:id` | `[ Message ]` (unexpired) |
| **POST** | `/api/support` | Submits support ticket | Private (Any role) | `{ subject, message }` | Created `SupportTicket` |
| **GET** | `/api/support` | Lists support tickets | Private (Admin) | None | `[ SupportTicket ]` |
| **PUT** | `/api/support/:id/resolve` | Resolves support ticket | Private (Admin) | Param: `:id` | Updated `SupportTicket` |
| **POST** | `/api/appeals` | Submits account unban appeal | Public | `{ mobileNumber, message }` | Created `Appeal` |
| **GET** | `/api/appeals` | Lists submitted appeals | Private (Admin) | None | `[ Appeal ]` |
| **PUT** | `/api/appeals/:id/resolve` | Resolves unban appeal | Private (Admin) | Param: `:id` | Updated `Appeal` |
| **GET** | `/api/announcements` | Gets announcements for role | Private (Any role) | None | `[ Announcement ]` |
| **GET** | `/api/admin/stats` | Fetches platform KPIs | Private (Admin) | None | User, trade, and dispute counts |
| **GET** | `/api/admin/users` | Lists all platform users | Private (Admin) | None | `[ User ]` |
| **PUT** | `/api/admin/users/:id/status` | Toggles user active state | Private (Admin) | Param: `:id` | Updated `User` status |
| **GET** | `/api/admin/listings` | Lists all listings for audit | Private (Admin) | None | `[ CropListing ]` |
| **PUT** | `/api/admin/listings/:id/status`| Updates listing moderation | Private (Admin) | `{ status }` | Updated `CropListing` |
| **GET** | `/api/admin/disputes` | Lists transaction disputes | Private (Admin) | None | `[ Dispute ]` |
| **PUT** | `/api/admin/disputes/:id/resolve`| Resolves dispute | Private (Admin) | `{ status, adminNotes }` | Updated `Dispute` |
| **POST** | `/api/admin/announcements` | Creates broadcast announcement | Private (Admin) | `{ title, message, targetRole, type }` | Created `Announcement` |
| **PUT** | `/api/admin/announcements/:id`| Updates announcement | Private (Admin) | Param: `:id` | Updated `Announcement` |
| **DELETE**| `/api/admin/announcements/:id`| Removes announcement | Private (Admin) | Param: `:id` | `{ message: "Deleted" }` |
| **POST** | `/api/admin/schemes` | Creates government scheme | Private (Admin) | Scheme creation fields | Created `Scheme` |
| **PUT** | `/api/admin/schemes/:id` | Modifies existing scheme | Private (Admin) | Param: `:id` | Updated `Scheme` |
| **DELETE**| `/api/admin/schemes/:id` | Deletes existing scheme | Private (Admin) | Param: `:id` | `{ message: "Deleted" }` |

---

## 7. ALGORITHMS, AI/ML & KEY LOGIC

### 7.1 Algorithmic Heuristic Pricing Engine
- **Implementation File**: [`server/controllers/insightController.js`](file:///c:/Users/USER/Desktop/Projects/KrushiBazaar/server/controllers/insightController.js#L15-L204)
- **Model Type**: Multi-Factor Weighted Heuristic with Benchmark Clamping.
- **Inputs**: `cropName`, `cropCategory`, `district`, `state`, `qualityGrade` (Premium/A/B/C), `isOrganic` (Boolean), `moisturePercentage` (Float).
- **Core Mathematical Formula**:
  $$\text{BasePrice} = (0.50 \times \bar{P}_{\text{nearby}}) + (0.30 \times \bar{P}_{\text{state}}) + (0.20 \times \bar{P}_{\text{last7Days}})$$
  $$\text{AdjustedPrice} = \text{BasePrice} \times M_{\text{grade}} \times M_{\text{organic}} \times M_{\text{moisture}} \times M_{\text{demand}}$$
  $$\text{RecommendedPrice} = \max(\text{Round}(\text{AdjustedPrice}), \text{Benchmark}_{\text{MSP}})$$
- **Factor Multipliers**:
  - $M_{\text{grade}}$: $\text{Premium} = 1.10$, $\text{Grade A} = 1.00$, $\text{Grade B} = 0.94$, $\text{Grade C} = 0.88$.
  - $M_{\text{organic}}$: $\text{Organic} = 1.18$, $\text{Conventional} = 1.00$.
  - $M_{\text{moisture}}$: If $\le 10\% \implies 1.02$; if $10\% < m \le 14\% \implies 1.00$; if $m > 14\% \implies \max(0.92, 1 - (m - 14) \times 0.015)$.
  - $M_{\text{demand}}$: Fixed at $1.05$.
- **Benchmark Clamping**: Evaluated against Minimum Support Price ($\text{Benchmark}_{\text{MSP}}$) in `server/data/cropBenchmarks.js` to guarantee farmers never receive an advisory below government safety nets.

### 7.2 Multimodal Generative AI Assistant
- **Implementation Files**: [`server/controllers/aiController.js`](file:///c:/Users/USER/Desktop/Projects/KrushiBazaar/server/controllers/aiController.js), [`client/src/components/farmer/AIChatbot.jsx`](file:///c:/Users/USER/Desktop/Projects/KrushiBazaar/client/src/components/farmer/AIChatbot.jsx)
- **Model Architecture**: Google Gemini Generative AI (`gemini-3.5-flash-lite` / `gemini-1.5-flash`).
- **Context Injection**: Injects authenticated user profile metadata (name, role, district, state) and the farmer's 5 most recent active crop listings (`quantity`, `cropName`, `expectedPrice`, `status`) to avoid hallucinations.
- **Multilingual Support**: Supports 10 native Indian regional languages (`mr-IN` Marathi, `hi-IN` Hindi, `ta-IN` Tamil, `te-IN` Telugu, `kn-IN` Kannada, `gu-IN` Gujarati, `bn-IN` Bengali, `pa-IN` Punjabi, `ml-IN` Malayalam, `en-IN` English) enforced via strict zero-code-mixing prompt instructions.
- **Auto-Expanding Input Interface**: Dynamically resizing textarea mimicking modern generative AI interfaces, automatically expanding height from $38\text{px}$ up to $125\text{px}$ as multiline questions are typed, with auto-scroll snapping to the top of newly arrived AI responses.

### 7.3 Society Procurement Offer Matching Rule
- **Implementation File**: [`server/controllers/cropListingController.js`](file:///c:/Users/USER/Desktop/Projects/KrushiBazaar/server/controllers/cropListingController.js#L540-L580)
- **Deterministic Business Rule**:
  - **Case A & C ($P_{\text{offered}} \ge P_{\text{asking}}$)**: If Society's procurement offer meets or exceeds the farmer's asking price, the transaction bypasses negotiation friction and automatically transitions status directly to `'published'`, immediately making the stock live for buyers.
  - **Case B ($P_{\text{offered}} < P_{\text{asking}}$)**: If Society offer is lower, status transitions to `'price_offered'` and requires explicit farmer approval (`'accept'` or `'reject'`). Upon acceptance, it publishes directly to the marketplace.

### 7.4 Transparent 3-Party Dual-Leg Payment Pipeline
- **Implementation Files**: [`server/controllers/orderController.js`](file:///c:/Users/USER/Desktop/Projects/KrushiBazaar/server/controllers/orderController.js), [`client/src/components/common/ThreePartyPaymentTracker.jsx`](file:///c:/Users/USER/Desktop/Projects/KrushiBazaar/client/src/components/common/ThreePartyPaymentTracker.jsx)
- **Pipeline Architecture**:
  - Stage 1: Buyer initiates payment to Society (`buyer_payment_sent` / `sent`).
  - Stage 2: Society verifies and logs receipt (`buyer_paid_society` / `received`).
  - Stage 3: Society disburses proceeds to supplying Farmer (`society_paid_farmer` / `sent`).
  - Stage 4: Farmer confirms credit receipt (`completed` / `received`).
  - Dual Mode Support: Both legs support either **Online Banking UTR** or **Mandi Cash Handover Vouchers** (`CR-B2S-XXXX` and `CR-S2F-XXXX`).

### 7.5 Ephemeral Chat Lifecycle & Background Data Ingestion
- **Implementation Files**: [`server/cron.js`](file:///c:/Users/USER/Desktop/Projects/KrushiBazaar/server/cron.js), [`server/services/marketPriceSync.js`](file:///c:/Users/USER/Desktop/Projects/KrushiBazaar/server/services/marketPriceSync.js), [`server/models/Message.js`](file:///c:/Users/USER/Desktop/Projects/KrushiBazaar/server/models/Message.js)
- **TTL Indexing**: Chat messages carry an `expiresAt` timestamp (default 7 days for unseen, 3 days for seen) indexed with MongoDB's background eviction engine (`expireAfterSeconds: 0`).
- **Cron Jobs**:
  - `0 0 * * *` (Midnight): Fetches up to 1,000 APMC records from `api.data.gov.in`, computes day-over-day price delta ($\Delta P$) and trend (`up`/`down`/`stable`).
  - `0 2 * * *` (2:00 AM): Aggregates chats with 0 remaining messages and purges empty conversation shells.

---

## 8. SECURITY & AUTHENTICATION

### 8.1 Authentication & Credential Management
- **Token Format**: Stateless JSON Web Tokens (JWT) signed using HMAC SHA-256 (`jsonwebtoken` v9.0.3) containing user `_id`, with configurable expiration (`JWT_EXPIRE=30d`).
- **Transport**: Transmitted via HTTP header `Authorization: Bearer <token>`.
- **Client Storage**: Persisted in browser `localStorage` under key `krushibazaar_user` and attached to outgoing Axios requests via default headers.
- **Password Security**: Passwords hashed using `bcryptjs` (v3.0.3) with salt work factor of 12. Passwords require minimum 8 characters, at least 1 uppercase letter, 1 number, and 1 special symbol. The schema explicitly designates `password: { select: false }` to avoid leakage during queries.

### 8.2 Role-Based Access Control (RBAC)
- Enforced at both route and socket level via [`authMiddleware.js`](file:///c:/Users/USER/Desktop/Projects/KrushiBazaar/server/middleware/authMiddleware.js):
  - `protect`: Verifies JWT validity, ensures user exists in DB, and checks `isActive === true` (account suspension guard).
  - `authorizeRoles(...roles)`: Restricts endpoints strictly to specified user roles (`farmer`, `buyer`, `society`, `admin`, `industry`).
  - Client-side: Handled via `ProtectedRoute` and `AdminRoute` wrappers in `App.jsx`.

### 8.3 Network & Application Hardening
- **Helmet**: Disables `x-powered-by`, sets HTTP Strict Transport Security (HSTS), and configures Cross-Origin Resource Policy.
- **Rate Limiting**:
  - Global API: 1,000 requests per 15-minute window (`/api`).
  - Auth Endpoints: 30 requests per 15-minute window (`/api/auth/login`, `/api/auth/send-otp`, `/api/auth/reset-password`).
- **NoSQL Injection Prevention**: Custom sanitization middleware running `express-mongo-sanitize` across `req.body`, `req.params`, and `req.query`, stripping keys containing `$` or `.`.
- **Parameter Pollution**: Guarded via `hpp()` middleware.
- **Input Validation**: Centralized in [`validators.js`](file:///c:/Users/USER/Desktop/Projects/KrushiBazaar/server/middleware/validators.js) using `express-validator` chains checking MongoDB ObjectIds, regex patterns, and string lengths.

---

## 9. UI/UX

### 9.1 Screen Catalogue & Navigation Structure
- **Public Routes**:
  - `/` Landing Page
  - `/market-prices` Public APMC Explorer
  - `/track/:id` Logistics Tracking
  - `/login` & `/register` Role-segmented Onboarding
- **Farmer Portal (`/farmer/*`)**:
  - `/dashboard`, `/market-prices`, `/create-listing`, `/my-listings`, `/offers`, `/messages`, `/transactions`, `/schemes`, `/analytics`, `/profile`, `/settings`, `/support`.
- **Buyer Portal (`/buyer/*`)**:
  - `/dashboard`, `/marketplace`, `/crop/:id`, `/orders`, `/saved`, `/messages`, `/payments-delivery`, `/transactions`, `/analytics`, `/profile`, `/settings`, `/support`.
- **Society Portal (`/society/*`)**:
  - `/dashboard/:stage` (Multi-stage tabs: `overview`, `request`, `deliver`, `inspect`, `grade`, `published`), `/crop/:id`, `/payments-delivery`, `/messages`, `/profile`, `/settings`, `/support`.
- **Admin Portal (`/admin/*`)**:
  - `/dashboard`, `/users`, `/appeals`, `/tickets`, `/listings`, `/announcements`, `/disputes`, `/schemes`, `/profile`, `/settings`, `/support`.

### 9.2 Multilingual & Accessibility Features
- **UI Localization**: Embedded Google Translate initialization element (`#google_translate_element`) synchronized with custom `LanguageSwitcher` supporting 10 languages: English, Hindi, Marathi, Tamil, Telugu, Kannada, Gujarati, Bengali, Punjabi, Malayalam.
- **Audio Multimodal UI**: Visual waveform indicators during voice dictation; text-to-speech speaker button on AI responses.
- **Visual Design**: Vanilla CSS design system with curated HSL green-earth color palettes, glassmorphic modal overlays, and status badges.

---

## 10. TESTING & PERFORMANCE

### 10.1 Existing Tests in Codebase
- **Verified Codebase Status**: *NOT FOUND IN CODE – needs author input*.
  - Verified: No unit, integration, or end-to-end test files exist in the repository (0 files matching `*.test.*` or `*.spec.*`).
  - No testing framework (such as Jest, Vitest, Mocha, Supertest, or Cypress) is installed in `server/package.json` or `client/package.json`.

### 10.2 Recommended Quantitative Experiments for Research Paper
To provide the quantitative validation expected in an IEEE publication, the author should run the following four empirical experiments:

#### Experiment A: API Response Latency & Concurrency Stress Test
- **Tool**: `autocannon` or `k6`
- **Objective**: Measure mean latency, 99th percentile latency (p99), and throughput (requests/sec) across authenticated vs unauthenticated endpoints.
- **Script / Command**:
  ```bash
  # Install Autocannon globally
  npm install -g autocannon

  # Test Public Marketplace endpoint (100 concurrent connections, 30 seconds)
  autocannon -c 100 -d 30 http://localhost:5000/api/listings

  # Test Heuristic Pricing Engine
  autocannon -c 50 -d 20 "http://localhost:5000/api/insights/price-recommendation?cropName=Wheat&district=Akola&state=Maharashtra&qualityGrade=A"
  ```

#### Experiment B: Pricing Algorithm Variance Analysis vs Real Mandi Trade
- **Objective**: Compare the output of `getPriceRecommendation` against actual APMC historical modal prices to compute Mean Absolute Error (MAE) and Root Mean Squared Error (RMSE):
  $$\text{MAE} = \frac{1}{N} \sum_{i=1}^{N} |P_{\text{recommended}} - P_{\text{actual}}|$$
- **Method**: Run a Node.js verification script comparing benchmarked predictions across 50 commodities against `server/cloud_marketprices.json`.

#### Experiment C: Web Vitals & Frontend Performance
- **Tool**: Google Lighthouse CLI
- **Objective**: Record First Contentful Paint (FCP), Largest Contentful Paint (LCP), Cumulative Layout Shift (CLS), and Total Blocking Time (TBT).
- **Command**:
  ```bash
  npx lighthouse http://localhost:5173 --output=json,html --output-path=./artifacts/lighthouse-report
  ```

#### Experiment D: System Usability Scale (SUS) Survey
- **Objective**: Evaluate rural accessibility across a sample of farmers, society operators, and commercial buyers.
- **Standard Scale**: 10 standard SUS questions scored from 1 to 5 to generate a composite score out of 100 (target: > 80 for rural agricultural applications).

---

## 11. DEPLOYMENT & SETUP

### 11.1 Prerequisites
- Node.js version 18.x or 20.x
- MongoDB local instance or MongoDB Atlas cluster connection URI
- Google Gemini API key (Google AI Studio)

### 11.2 Environment Variables (Names only – No Secrets Disclosed)
#### Server Environment (`server/.env`)
- `NODE_ENV`: Runtime mode (`development` / `production`)
- `PORT`: Server listen port (default: `5000`)
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Secret key for JWT signing
- `JWT_EXPIRE`: JWT validity duration (e.g., `30d`)
- `FRONTEND_URL`: Allowed CORS origin(s) (e.g., `http://localhost:5173`)
- `EMAIL_USER`: SMTP email address for OTP delivery
- `EMAIL_PASS`: SMTP email app password
- `GEMINI_API_KEY`: Google Generative AI API authentication key
- `DATAGOV_API_KEY`: API key for `data.gov.in` (Agmarknet)
- `DATAGOV_RESOURCE_ID`: Resource ID for Mandi Prices
- `MESSAGE_UNSEEN_RETENTION_DAYS`: Unseen chat message TTL
- `MESSAGE_SEEN_RETENTION_DAYS`: Seen chat message TTL

#### Client Environment (`client/.env`)
- `VITE_API_URL`: Backend API base URL (e.g., `http://localhost:5000/api`)
- `VITE_SOCKET_URL`: Socket.IO server URL (e.g., `http://localhost:5000`)

### 11.3 Step-by-Step Execution
```bash
# 1. Start Server
cd server
npm install
npm run dev      # Runs on port 5000 via nodemon

# 2. Seed Initial Agricultural Benchmarks & Categories
node seeder.js

# 3. Start Client
cd ../client
npm install
npm run dev      # Runs on port 5173 via Vite
```

---

## 12. LIMITATIONS & GAPS

Identified through direct inspection of the codebase:
1. **Absence of Real Financial Payment Gateway**: While the 3-party payment tracker thoroughly captures transaction references, cash vouchers, and verification timestamps, there is no direct payment gateway webhook integration (e.g., Razorpay, Cashfree, or UPI Intent API). Transfers rely on manual UTR / Voucher entry.
2. **Missing Automated Testing Suite**: Zero unit or integration tests exist in both `client` and `server`. Regression testing must be performed manually.
3. **Client-Side Token Storage in LocalStorage**: JWT tokens are stored in `localStorage` rather than `HttpOnly`, `SameSite` secure cookies, leaving tokens susceptible to Cross-Site Scripting (XSS) if client sanitization fails.
4. **External API Dependence & Rate Limiting**: The live mandi lookup depends on `data.gov.in`. In the event of API downtime, the system falls back to static seed data (`server/data/cropBenchmarks.js` or `MarketPrice` collection), which may not reflect intra-day price surges.
5. **Simulated Trend Data in Development Mode**: When live government data lacks historical day-to-day records, `insightController.js` simulates percentage changes (1%–5%) for dashboard visualization (lines 272–276).
6. **Single Database Instance**: The current architecture uses a single shared MongoDB instance for transactional order data, market prices, and ephemeral chat messages without read replicas or sharding.

---

## 13. FUTURE SCOPE

Based on existing architectural extension points:
1. **Automated Banking Webhooks & UPI Auto-Escrow**: Direct integration of NPCI UPI Deep-Linking or Escrow-as-a-Service banking APIs to automatically verify UTR numbers and disburse payments upon delivery.
2. **Edge AI / On-Device Computer Vision Grading**: Training a lightweight Convolutional Neural Network (YOLOv8 / MobileNet) running via TensorFlow.js on the society inspector's mobile camera to replace manual parameter entry with automated visual quality classification.
3. **Logistics Fleet Telematics Integration**: Direct GPS integration with commercial transport aggregators for automated vehicle milestone updates.
4. **Microservices Decomposition**: Decoupling the Gemini AI Advisory service and the Agmarknet Market Data ingestion service into dedicated serverless microservices.

---

## 14. RESEARCH PAPER MAPPING

### 14.1 Recommended Paper Titles
1. *KrushiBazaar: An Intermediated Multi-Stakeholder Agricultural Supply Chain and Quality-Grading Platform for Smallholder Ecosystems*
2. *Decentralized Cooperative Mandi: A Transparent Three-Party Payment and Quality Assurance Architecture for Indian Agriculture*
3. *Intelligent Agricultural Marketplaces: Combining Statutory MSP-Clamped Heuristic Pricing and Multimodal Vernacular LLMs for Smallholder Empowerment*

### 14.2 Genuine Novelty Claims Supported by the Code
- **The Cooperative Society Intermediary Paradigm**: Replaces unscalable direct farmer-to-buyer models with a structured PACS/Society hub performing formalized QC laboratory inspection, standardized grading, and direct marketplace publishing.
- **MSP-Guarded Heuristic Pricing Engine**: A non-black-box mathematical pricing formula combining multi-level APMC averages (district, state, national), moisture deductions, and organic bonuses, with mathematical clamping against government statutory minimums.
- **Dual-Leg Three-Party Payment Verification**: Solves rural payment mistrust by supporting parallel physical cash voucher workflows alongside digital DBT/UTR tracking with explicit multi-role sign-offs.
- **Multimodal Context-Injected Vernacular Advisory**: Integrates Gemini Vision and speech processing with user farm listing data injection to prevent LLM hallucinations while supporting 10 Indian regional languages.

### 14.3 IEEE Paper Section Plan
- **Abstract**: Context of Indian APMC mandi fragmentation; proposed KrushiBazaar platform; intermediary society model; heuristic pricing; quantitative results.
- **1. Introduction**: Agricultural market failures in developing economies; middleman exploitation; need for institutional intermediaries; research contributions.
- **2. Literature Review**:
  - *Keywords to search*: "Agricultural supply chain transparency", "APMC mandi reforms", "Heuristic crop price forecasting", "PACS cooperative societies digitalization", "Vernacular NLP for rural farmers".
- **3. System Design & Architecture**: Detailed breakdown of the 4-tier model, role state machines, and Mermaid architecture diagrams.
- **4. Methodology & Key Algorithms**:
  - Formalization of the Heuristic Pricing Algorithm.
  - Multi-parameter QC laboratory inspection and grading pipeline.
  - Three-party dual-leg payment verification pipeline.
- **5. Implementation**: Tech stack details, Express 5 security middleware, Socket.IO event protocol, and Gemini system prompt design.
- **6. Results & Discussion**: Performance benchmarking charts (from Experiment A), pricing error metrics (from Experiment B), Lighthouse Web Vitals, and SUS usability scores.
- **7. Limitations & Future Directions**: Absence of automated banking webhooks; manual grading metrics; path toward edge computer vision.
- **8. Conclusion**: Summary of project impact on agricultural transparency.

### 14.4 Evidence Collection Checklist
| Required Evidence | Exact Method to Obtain from Codebase / Environment |
| :--- | :--- |
| **QC Lab Inspection UI Screenshot** | Open `/society/dashboard/inspect`, inspect a delivered lot, capture visual grading form. |
| **Three-Party Payment Tracker Screenshot** | Open `/buyer/orders` or `/buyer/payments-delivery`, capture the dual-stage verification pipeline. |
| **AI Vernacular Voice Chat Screenshot** | Open `/farmer/dashboard`, trigger voice dictation in Marathi/Hindi, capture Marathi response with expanding textbox. |
| **API Latency Table** | Execute `autocannon` commands from Section 10.2 and record average latency, p99, and requests/sec. |
| **Pricing Algorithm vs APMC Error Curve** | Run comparisons of `getPriceRecommendation` against `server/cloud_marketprices.json`. |

---

## 15. MISSING INFORMATION CHECKLIST

The following information could not be found in the workspace files and requires author input:
1. **Team Members & Academic Affiliation**: Names of students, department (e.g., Computer Engineering / Information Technology), college/university name, and city.
2. **Faculty Project Guide / Advisor**: Name, title, and institutional credentials of the supervising guide.
3. **Live Production Deployment URL**: Whether KrushiBazaar is hosted live on Vercel, AWS, Render, or DigitalOcean.
4. **Primary Field Data Sources**: Whether local survey data was collected from specific Maharashtra APMC mandis (e.g., Akola, Akot, Amravati, Latur, Sangli) or farmers.
5. **Funding or Grant Acknowledgments**: Any college research funding, government hackathon sponsorship, or institutional support.

---

## SUMMARY: 5 STRONGEST & 5 WEAKEST POINTS FOR RESEARCH

### Top 5 Strongest Points (Highlight in Paper)
1. **Real-World Intermediary Architecture**: Grounded in the actual institutional structure of Indian cooperative societies (PACS) rather than idealistic direct farmer-to-consumer models that fail in bulk industrial commodities.
2. **MSP-Clamped Heuristic Pricing Engine**: Mathematically sound, transparent, and legally conscious pricing algorithm that prevents distress selling below statutory minimums.
3. **Rigorous QC Laboratory & Supply Chain State Machine**: An enforceable crop inspection pipeline that logs physical defects, moisture, and impurities before assigning official grades (Grades A/B/C/Premium) and publishing to the marketplace.
4. **Transparent Three-Party Dual-Leg Payment Tracking**: Dual-track financial verification (online UTR vs. mandi cash handover vouchers) across both legs (Buyer ➔ Society and Society ➔ Farmer) with role-specific confirmations.
5. **Inclusive Vernacular Multimodal AI**: Native voice-to-text, text-to-voice, vision analysis, auto-growing input interface, and contextual farm listing injection in 10 Indian languages.

### Top 5 Weakest Points (Address or Fix Before Submission)
1. **Zero Automated Test Coverage**: Total lack of unit/integration test suites (fix by adding Jest/Supertest coverage for pricing and auth endpoints).
2. **Manual Payment Reference Entry**: Absence of a programmatic payment gateway webhook (explain in paper as a deliberate design decision to accommodate rural cash vouchers and RTGS banking limits).
3. **Synthetic Trend Fallback in Code**: Presence of simulated percentage fluctuations when live APMC historical feeds are unavailable (replace or validate with real historical time-series datasets).
4. **Client-Side Token Storage**: Storing JWT in `localStorage` rather than `HttpOnly` cookies (document security rationale or upgrade to cookie sessions).
5. **Manual Metric Entry for QC**: Produce inspection currently relies on manual metric entry by inspectors rather than automated machine learning image classification (frame as a prime opportunity in Future Scope).
