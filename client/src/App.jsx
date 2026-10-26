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
const Traceability = React.lazy(() => import('./pages/Traceability'));
const TrackOrder = React.lazy(() => import('./pages/Public/TrackOrder'));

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
const MyOrders = React.lazy(() => import('./pages/Buyer/MyOrders'));
const SavedListings = React.lazy(() => import('./pages/Buyer/SavedListings'));

const Transactions = React.lazy(() => import('./pages/Transactions'));
const ComingSoon = React.lazy(() => import('./pages/ComingSoon'));
const ChatPage = React.lazy(() => import('./pages/ChatPage'));

const SocietyDashboard = React.lazy(() => import('./pages/Society/SocietyDashboard'));
const SocietyCropDetail = React.lazy(() => import('./pages/Society/SocietyCropDetail'));

const AdminDashboard = React.lazy(() => import('./pages/Admin/AdminDashboard'));
const UserManagement = React.lazy(() => import('./pages/Admin/UserManagement'));
const AdminAppeals = React.lazy(() => import('./pages/Admin/AdminAppeals'));
const SupportTickets = React.lazy(() => import('./pages/Admin/SupportTickets'));
const AdminListings = React.lazy(() => import('./pages/Admin/AdminListings'));
const AdminAnnouncements = React.lazy(() => import('./pages/Admin/AdminAnnouncements'));
const AdminDisputes = React.lazy(() => import('./pages/Admin/AdminDisputes'));
const AdminSchemes = React.lazy(() => import('./pages/Admin/AdminSchemes'));
const AdminSupport = React.lazy(() => import('./pages/Admin/AdminSupport'));

const UserProfile = React.lazy(() => import('./pages/Shared/UserProfile'));
const UserSettings = React.lazy(() => import('./pages/Shared/UserSettings'));
const HelpSupport = React.lazy(() => import('./pages/Shared/HelpSupport'));
const PaymentsAndDelivery = React.lazy(() => import('./pages/Shared/PaymentsAndDelivery'));

// Helper to determine payments-delivery redirect
function PaymentsDeliveryRedirect() {
  const { user } = useAuth();
  if (user?.role === 'farmer') return <Navigate to="/farmer/transactions" replace />;
  if (user?.role === 'society') return <Navigate to="/society/payments-delivery" replace />;
  if (user?.role === 'buyer' || user?.role === 'industry') return <Navigate to="/buyer/payments-delivery" replace />;
  return <Navigate to="/login" replace />;
}

// Helper to determine home path based on role
const getHomePath = (role) => {
  switch(role) {
    case 'admin': return '/admin/dashboard';
    case 'farmer': return '/farmer/dashboard';
    case 'buyer': return '/buyer/dashboard';
    case 'society': return '/society/dashboard';
    default: return '/login';
  }
};

// Protected Route wrapper
function ProtectedRoute({ children, requiredRole }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to={getHomePath(user?.role)} replace />;
  }
  return children;
}

// Guest-only route
function GuestRoute({ children }) {
  const { isAuthenticated, user } = useAuth();
  if (isAuthenticated) {
    return <Navigate to={getHomePath(user?.role)} replace />;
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
        <Route path="/verify/:id" element={<Traceability />} />
        <Route path="/track/:id" element={<TrackOrder />} />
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
          <Route path="listings" element={<Navigate to="my-listings" replace />} />
          <Route path="offers" element={<Offers />} />
          <Route path="messages" element={<ChatPage />} />
          <Route path="payments-delivery" element={<Navigate to="../transactions" replace />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="schemes" element={<GovernmentSchemes />} />
          <Route path="analytics" element={<FarmerAnalytics />} />
          <Route path="profile" element={<UserProfile />} />
          <Route path="settings" element={<UserSettings />} />
          <Route path="support" element={<HelpSupport />} />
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
          <Route path="marketplace/:id" element={<CropDetail />} />
          <Route path="crop/:id" element={<CropDetail />} />
          <Route path="orders" element={<MyOrders />} />
          <Route path="my-offers" element={<Navigate to="../orders" replace />} />
          <Route path="saved" element={<SavedListings />} />
          <Route path="messages" element={<ChatPage />} />
          <Route path="payments-delivery" element={<PaymentsAndDelivery />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="analytics" element={<BuyerAnalytics />} />
          <Route path="profile" element={<UserProfile />} />
          <Route path="settings" element={<UserSettings />} />
          <Route path="support" element={<HelpSupport />} />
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
          <Route path="tickets" element={<SupportTickets />} />
          <Route path="listings" element={<AdminListings />} />
          <Route path="announcements" element={<AdminAnnouncements />} />
          <Route path="disputes" element={<AdminDisputes />} />
          <Route path="schemes" element={<AdminSchemes />} />
          <Route path="profile" element={<UserProfile />} />
          <Route path="settings" element={<UserSettings />} />
          <Route path="support" element={<HelpSupport />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* Society Routes */}
        <Route path="/society" element={
          <ProtectedRoute requiredRole="society">
            <DashboardLayout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={<Navigate to="/society/dashboard/overview" replace />} />
          <Route path="dashboard/:stage" element={<SocietyDashboard />} />
          <Route path="crop/:id" element={<SocietyCropDetail />} />
          <Route path="payments-delivery" element={<PaymentsAndDelivery />} />
          <Route path="messages" element={<ChatPage />} />
          <Route path="profile" element={<UserProfile />} />
          <Route path="settings" element={<UserSettings />} />
          <Route path="support" element={<HelpSupport />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Route>


        {/* Shared Payments & Delivery Redirect */}
        <Route path="/payments-delivery" element={
          <ProtectedRoute>
            <PaymentsDeliveryRedirect />
          </ProtectedRoute>
        } />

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
