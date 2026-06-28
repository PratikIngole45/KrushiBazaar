import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { buyerDashboardStats } from '../../data/mockData';
import CropAlertsPanel from '../../components/buyer/CropAlertsPanel';
import './BuyerDashboard.css';
import '../Farmer/FarmerDashboard.css';

export default function BuyerDashboard() {
  const { user } = useAuth();

  return (
    <div className="buyer-dashboard animate-fade-in">
      <div className="welcome-banner buyer-welcome">
        <div className="welcome-text">
          <h1>Welcome, {user?.name || 'Buyer'}! 🛒</h1>
          <p>Find fresh crops directly from farmers at the best prices</p>
        </div>
        <Link to="/buyer/marketplace" className="btn btn-accent">
          🔍 Browse Marketplace
        </Link>
      </div>

      <div className="stats-cards">
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-blue">🛒</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{buyerDashboardStats.activePurchases}</span>
            <span className="dash-stat-label">Active Purchases</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-green">✅</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{buyerDashboardStats.totalPurchases}</span>
            <span className="dash-stat-label">Total Purchases</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-gold">💳</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">₹{(buyerDashboardStats.monthSpending / 1000).toFixed(0)}K</span>
            <span className="dash-stat-label">This Month Spending</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-red">♡</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{buyerDashboardStats.savedListings}</span>
            <span className="dash-stat-label">Saved Listings</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-4)' }}>🔔 Recent Notifications</h3>
          <div className="activity-list">
            {[
              { icon: '✅', text: 'Ramesh Patil accepted your offer for Soybean — ₹5,350/Q', time: '1 hour ago' },
              { icon: '💬', text: 'New message from Ganesh regarding Onion listing', time: '3 hours ago' },
              { icon: '🌾', text: 'New Soybean listing near Akola — 50Q at ₹5,400/Q', time: '5 hours ago' },
              { icon: '💳', text: 'Token payment of ₹2,000 successful', time: '1 day ago' },
            ].map((item, i) => (
              <div key={i} className="activity-item">
                <span className="activity-icon">{item.icon}</span>
                <div className="activity-info">
                  <p className="activity-text">{item.text}</p>
                  <span className="activity-time">{item.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-4)' }}>⚡ Quick Actions</h3>
          <div className="quick-actions-grid">
            <Link to="/buyer/marketplace" className="quick-action-btn">
              <span>🔍</span>
              <span>Browse Crops</span>
            </Link>
            <Link to="/buyer/my-offers" className="quick-action-btn">
              <span>💰</span>
              <span>My Offers ({buyerDashboardStats.pendingOffers})</span>
            </Link>
            <Link to="/buyer/saved" className="quick-action-btn">
              <span>♡</span>
              <span>Saved Listings</span>
            </Link>
            <Link to="/buyer/messages" className="quick-action-btn">
              <span>💬</span>
              <span>Messages</span>
            </Link>
          </div>
        </div>

        {/* Crop Alerts Panel */}
        <CropAlertsPanel />
      </div>
    </div>
  );
}
