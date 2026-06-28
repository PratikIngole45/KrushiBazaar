# KrushiBazaar 🌾

A smart agricultural marketplace connecting Farmers directly with Buyers to eliminate middlemen, provide APMC market prices, and negotiate deals.

## Features Built
- 🧑‍🌾 **Role-Based Authentication:** Separate dashboards for Farmers and Buyers.
- 📊 **Live APMC Market Prices:** Seeded with sample Indian market prices.
- 📦 **Crop Marketplace:** Farmers can list crops, buyers can filter and browse.
- 📱 **Mobile First Design:** Accessible layout with custom CSS (no external bloated frameworks).
- ☁️ **Cloud Ready:** MongoDB Atlas & MSG91 OTP integrations.

## Environment Variables

### Backend (`server/.env`)
Create a `.env` file in the `server` directory using `server/.env.example` as a template.

**Required variables:**
- `NODE_ENV`: 'development' or 'production'
- `PORT`: 5000
- `MONGODB_URI`: Local URI or MongoDB Atlas Connection String
- `JWT_SECRET`: Any secure random string

**Optional but recommended for production:**
- `MSG91_AUTH_KEY`: Your MSG91 authentication key
- `MSG91_SENDER_ID`: 6-character sender ID (e.g., KBAZAR)
- `MSG91_TEMPLATE_ID`: Your approved SMS template ID

## Database Setup (MongoDB Atlas)
To deploy this project using a cloud database:
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) and create a free account.
2. Create a Free "M0" Cluster.
3. In Database Access, create a database user with a password.
4. In Network Access, allow access from anywhere (`0.0.0.0/0`).
5. Click **Connect**, choose **Connect your application**, and copy the connection string.
6. Replace `<username>` and `<password>` in the connection string and paste it as your `MONGODB_URI` in `.env`.

## Deployment Instructions

### 1. Deploying the Backend (Render/Railway)
1. Push your code to a GitHub repository.
2. Go to [Render](https://render.com) and create a new **Web Service**.
3. Connect your GitHub repository.
4. Set the Root Directory to `server`.
5. Build Command: `npm install`
6. Start Command: `npm start`
7. In Environment Variables, add all variables from your `.env` file (`MONGODB_URI`, `JWT_SECRET`, etc.).
8. Click **Deploy**. Note your new backend URL (e.g., `https://krushibazar-api.onrender.com`).

### 2. Deploying the Frontend (Vercel)
1. Go to [Vercel](https://vercel.com) and click **Add New Project**.
2. Import your GitHub repository.
3. Set the Framework Preset to **Vite**.
4. Set the Root Directory to `client`.
5. Under Environment Variables, add your backend API URL (if required by your frontend logic). Note: Currently, the frontend proxies API requests in dev, but in production, you must update the Axios base URLs to point to your deployed Render URL.
6. Click **Deploy**.

## Local Development
1. Start backend: `cd server && npm run dev`
2. Start frontend: `cd client && npm run dev`
