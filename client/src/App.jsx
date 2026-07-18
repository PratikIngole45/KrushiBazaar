import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ScrollToTop from './components/common/ScrollToTop';

// Layout & Core
import DashboardLayout from './components/layout/DashboardLayout';
import AdminRoute from './components/auth/AdminRoute';

// Lazy load all pages for better performance
const LandingPage = React.lazy(() => import('./pages/LandingPage/LandingPage'));
const LoginPage = React.lazy(() => import('./pages/Auth/LoginPage'));
const RegisterPage = React.lazy(() => import('./pages/Auth/RegisterPage'));
const PublicMarketPrices = React.lazy(() => import('./pages/Public/PublicMarketPrices'));

const FarmerDashboard = React.lazy(() => import('./pages/Farmer/FarmerDashboard'));
const MarketPrices = React.lazy(() => import('./pages/Farmer/MarketPrices'));
const CreateListing = React.lazy(() => import('./pages/Farmer/CreateListing'));
const MyListings = React.lazy(() => import('./pages/Farmer/MyListings'));
const GovernmentSchemes = React.lazy(() => import('./pages/Farmer/GovernmentSchemes'));
const FarmerAnalytics = React.lazy(() => import('./pages/Farmer/FarmerAnalytics'));
const Offers = React.lazy(() => import('./pages/Farmer/Offers'));

const BuyerDashboard = React.lazy(() => import('./pages/Buyer/BuyerDashboard'));
const Marketplace = React.lazy(() => import('./pages/Buyer/Marketplace'));
const CropDetail = React.lazy(() => import('./pages/Buyer/CropDetail'));
const BuyerAnalytics = React.lazy(() => import('./pages/Buyer/BuyerAnalytics'));
const MyOffers = React.lazy(() => import('./pages/Buyer/MyOffers'));
const SavedListings = React.lazy(() => import('./pages/Buyer/SavedListings'));

const Transactions = React.lazy(() => import('./pages/Transactions'));
const ComingSoon = React.lazy(() => import('./pages/ComingSoon'));
const ChatPage = React.lazy(() => import('./pages/ChatPage'));

const AdminDashboard = React.lazy(() => import('./pages/Admin/AdminDashboard'));
const UserManagement = React.lazy(() => import('./pages/Admin/UserManagement'));
const AdminAppeals = React.lazy(() => import('./pages/Admin/AdminAppeals'));

// Protected Route wrapper
function ProtectedRoute({ children, requiredRole }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (requiredRole && user?.role !== requiredRole) {
    const redirectPath = user?.role === 'admin' ? '/admin/dashboard' : (user?.role === 'farmer' ? '/farmer/dashboard' : '/buyer/dashboard');
    return <Navigate to={redirectPath} replace />;
  }
  return children;
}

// Guest-only route
function GuestRoute({ children }) {
  const { isAuthenticated, user } = useAuth();
  if (isAuthenticated) {
    const redirectPath = user?.role === 'admin' ? '/admin/dashboard' : (user?.role === 'farmer' ? '/farmer/dashboard' : '/buyer/dashboard');
    return <Navigate to={redirectPath} replace />;
  }
  return children;
}

function AppRoutes() {
  return (
    <Suspense fallback={<div className="spinner" style={{ margin: '100px auto' }}></div>}>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/market-prices" element={<PublicMarketPrices />} />
        <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />

        {/* Farmer Routes */}
        <Route path="/farmer" element={
          <ProtectedRoute requiredRole="farmer">
            <DashboardLayout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={<FarmerDashboard />} />
          <Route path="market-prices" element={<MarketPrices />} />
          <Route path="create-listing" element={<CreateListing />} />
          <Route path="my-listings" element={<MyListings />} />
          <Route path="offers" element={<Offers />} />
          <Route path="messages" element={<ChatPage />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="schemes" element={<GovernmentSchemes />} />
          <Route path="analytics" element={<FarmerAnalytics />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* Buyer Routes */}
        <Route path="/buyer" element={
          <ProtectedRoute requiredRole="buyer">
            <DashboardLayout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={<BuyerDashboard />} />
          <Route path="marketplace" element={<Marketplace />} />
          <Route path="crop/:id" element={<CropDetail />} />
          <Route path="my-offers" element={<MyOffers />} />
          <Route path="saved" element={<SavedListings />} />
          <Route path="messages" element={<ChatPage />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="analytics" element={<BuyerAnalytics />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* Admin Routes */}
        <Route path="/admin" element={
          <AdminRoute>
            <DashboardLayout />
          </AdminRoute>
        }>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="appeals" element={<AdminAppeals />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={
          <div style={{ textAlign: 'center', padding: '100px 20px' }}>
            <h1 style={{ fontSize: '4rem', marginBottom: '16px' }}>🤷</h1>
            <h2>Page Not Found</h2>
            <p style={{ color: '#757575', marginBottom: '24px' }}>The page you're looking for doesn't exist.</p>
            <a href="/" className="btn btn-primary">Go Home</a>
          </div>
        } />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
