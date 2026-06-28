import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { farmerDashboardStats, mockMarketPrices } from '../../data/mockData';
import WeatherWidget from '../../components/farmer/WeatherWidget';
import './FarmerDashboard.css';

export default function FarmerDashboard() {
  const { user } = useAuth();
  const topPrices = mockMarketPrices.filter(p => p.state === 'Maharashtra').slice(0, 4);

  return (
    <div className="farmer-dashboard animate-fade-in">
      {/* Welcome */}
      <div className="welcome-banner">
        <div className="welcome-text">
          <h1>नमस्कार, {user?.name || 'Farmer'}! 🌾</h1>
          <p>Here's your farm business overview for today</p>
        </div>
        <Link to="/farmer/create-listing" className="btn btn-primary">
          ➕ Create New Listing
        </Link>
      </div>

      {/* Stats */}
      <div className="stats-cards">
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-green">🌾</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{farmerDashboardStats.activeListings}</span>
            <span className="dash-stat-label">Active Listings</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-gold">💰</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{farmerDashboardStats.pendingOffers}</span>
            <span className="dash-stat-label">Pending Offers</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-blue">💳</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">₹{(farmerDashboardStats.monthSales / 1000).toFixed(0)}K</span>
            <span className="dash-stat-label">This Month Sales</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-red">⭐</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{farmerDashboardStats.avgRating}</span>
            <span className="dash-stat-label">Average Rating</span>
          </div>
        </div>
      </div>

      {/* Quick Actions + Market Preview */}
      <div className="dashboard-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {/* Weather Widget */}
          <WeatherWidget />

          {/* AI Recommendation */}
          <div className="ai-recommend-card card">
          <div className="ai-badge">🤖 AI Insight</div>
          <h3>Best Time to Sell Soybean</h3>
          <p>
            Soybean prices at Akot APMC are <strong className="price-up">₹5,350/Q</strong> today, 
            up 2.3% from yesterday. Based on the trend, prices are expected to remain strong this week.
          </p>
          <div className="ai-recommend-action">
            <span className="badge badge-green">📈 Recommended: List Now</span>
            <Link to="/farmer/create-listing" className="btn btn-sm btn-outline">Create Listing</Link>
          </div>
        </div>
        </div>

        {/* Market Prices Preview */}
        <div className="market-preview card">
          <div className="market-preview-header">
            <h3>📊 Today's Market Prices</h3>
            <Link to="/farmer/market-prices" className="form-link">View All →</Link>
          </div>
          <div className="market-preview-list">
            {topPrices.map((price) => (
              <div key={price.id} className="market-preview-item">
                <div className="mpi-crop">
                  <span className="mpi-name">{price.cropName}</span>
                  <span className="mpi-market">{price.marketName}</span>
                </div>
                <div className="mpi-price">
                  <span className="mpi-avg">₹{price.avgPrice.toLocaleString('en-IN')}</span>
                  <span className={`mpi-change ${price.trend}`}>
                    {price.trend === 'up' ? '📈' : price.trend === 'down' ? '📉' : '➡️'}
                    {price.priceChange >= 0 ? '+' : ''}{price.priceChange}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card recent-activity">
        <h3 style={{ marginBottom: 'var(--space-4)' }}>Recent Activity</h3>
        <div className="activity-list">
          {[
            { icon: '🛒', text: 'New offer received for Soybean (50Q) — ₹5,200/Q from Suresh Traders', time: '2 hours ago', type: 'offer' },
            { icon: '💬', text: 'New message from Mahesh regarding Cotton listing', time: '4 hours ago', type: 'message' },
            { icon: '📈', text: 'Soybean price increased by 2.3% at Akot APMC', time: '6 hours ago', type: 'price' },
            { icon: '✅', text: 'Deal completed! Wheat sold to Ravi Traders for ₹2,950/Q', time: '1 day ago', type: 'deal' },
            { icon: '⭐', text: 'Ravi Traders rated you 5 stars!', time: '1 day ago', type: 'review' },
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
    </div>
  );
}
