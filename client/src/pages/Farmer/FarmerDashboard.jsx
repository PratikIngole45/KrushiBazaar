import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import WeatherWidget from '../../components/farmer/WeatherWidget';
import AIChatbot from '../../components/farmer/AIChatbot';
import './FarmerDashboard.css';

export default function FarmerDashboard() {
  const { user } = useAuth();

  // State for dynamic data
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [marketPrices, setMarketPrices] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chatPrompt, setChatPrompt] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = user?.token;
        if (!token) return;

        const config = { headers: { Authorization: `Bearer ${token}` } };

        // Fetch data in parallel
        const [statsRes, notifRes, priceRes, insightRes] = await Promise.all([
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/analytics/farmer`, config),
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/notifications`, config),
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/market-prices?state=${encodeURIComponent(user.state || 'Maharashtra')}`),
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/insights/dashboard`, config)
        ]);

        setStats(statsRes.data.summary);
        setNotifications(notifRes.data.slice(0, 5)); // Get top 5 recent notifications
        setMarketPrices(priceRes.data.slice(0, 4));  // Get top 4 prices
        setInsights(insightRes.data);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  const handleAskAI = (cropName, marketName) => {
    setChatPrompt(`Give me a detailed market report for ${cropName} in ${marketName}. Should I sell today or wait?`);
    setIsChatOpen(true);
  };

  const [showWatchlistModal, setShowWatchlistModal] = useState(false);
  const [watchlistInput, setWatchlistInput] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const fetchInsights = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${user?.token}` } };
      const insightRes = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/insights/dashboard?t=${new Date().getTime()}`, config);
      setInsights(insightRes.data);
    } catch (err) {
      console.error('Error fetching fresh insights', err);
    }
  };

  const handleToggleWatchlist = async (cropName) => {
    if (!cropName.trim()) return;
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/insights/watchlist`, { cropName }, config);

      // Fetch fresh insights from the backend so the AI recommendation updates instantly
      await fetchInsights();

      setToastMessage(`${cropName} updated in your market watchlist!`);
      setTimeout(() => setToastMessage(''), 3000);
      setWatchlistInput('');

    } catch (error) {
      console.error('Watchlist error:', error);
      setToastMessage('Failed to update watchlist.');
      setTimeout(() => setToastMessage(''), 3000);
    }
  };

  // Helper to format date relative to now
  const getTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffMins > 0) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    return 'Just now';
  };

  // Helper to get icon for notification
  const getNotifIcon = (type) => {
    switch (type) {
      case 'offer': return '💰';
      case 'message': return '💬';
      case 'alert': return '⚠️';
      case 'deal': return '✅';
      case 'system': return '📢';
      default: return '🔔';
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div className="spinner" style={{ width: 40, height: 40, borderWidth: 4 }}></div>
      </div>
    );
  }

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

      {/* Stats Cards */}
      <div className="stats-cards">
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-green">🌾</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{stats?.activeListings || 0}</span>
            <span className="dash-stat-label">Active Listings</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-gold">💰</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{stats?.pendingOffers || 0}</span>
            <span className="dash-stat-label">Pending Offers</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-blue">💳</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">₹{((stats?.monthSales || 0) / 1000).toFixed(0)}K</span>
            <span className="dash-stat-label">This Month Sales</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-red">⭐</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{stats?.avgRating || '0.0'}</span>
            <span className="dash-stat-label">Average Rating</span>
          </div>
        </div>
      </div>

      {/* Quick Stats Section */}
      <div className="quick-stats-container">
        <div className="quick-stat-item">
          <div className="qs-icon">📦</div>
          <div className="qs-info">
            <span className="qs-label">Total Crops Sold</span>
            <span className="qs-value">{stats?.soldListings || 0}</span>
          </div>
        </div>
        <div className="quick-stat-item">
          <div className="qs-icon">📈</div>
          <div className="qs-info">
            <span className="qs-label">Total Earnings</span>
            <span className="qs-value highlight">₹{(stats?.totalRevenue || 0).toLocaleString('en-IN')}</span>
          </div>
        </div>
        <div className="quick-stat-item">
          <div className="qs-icon">🎯</div>
          <div className="qs-info">
            <span className="qs-label">Success Rate</span>
            <span className="qs-value highlight-primary">{stats?.successRate || 0}%</span>
          </div>
        </div>
      </div>

      {/* Quick Actions + Market Preview */}
      <div className="dashboard-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {/* AI Recommendation (Market Trend) */}
          {insights?.marketInsight && (
            <div className="ai-recommend-card card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div className="ai-badge">🤖 AI Insight</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => handleToggleWatchlist(insights.marketInsight.cropName)}
                    className="btn btn-sm"
                    style={{ 
                      background: user?.marketWatchlist?.includes(insights.marketInsight.cropName) ? 'var(--gray-100)' : 'transparent', 
                      border: '1px solid var(--primary)', 
                      color: user?.marketWatchlist?.includes(insights.marketInsight.cropName) ? 'var(--gray-600)' : 'var(--primary-dark)', 
                      fontSize: '0.8rem', padding: '2px 8px' 
                    }}
                    title={`Toggle tracking for ${insights.marketInsight.cropName}`}
                  >
                    {user?.marketWatchlist?.includes(insights.marketInsight.cropName) ? '✓ Tracking' : '➕ Track'} {insights.marketInsight.cropName}
                  </button>
                  <button
                    onClick={() => setShowWatchlistModal(true)}
                    className="btn btn-sm"
                    style={{ background: 'transparent', border: '1px solid var(--border-color)', fontSize: '0.8rem', padding: '2px 8px' }}
                    title="Add a different crop to your watchlist"
                  >
                    ➕ Other
                  </button>
                </div>
              </div>
              <h3>{insights.marketInsight.title}</h3>
              <p>
                {insights.marketInsight.message}
              </p>
              <div className="ai-recommend-action" style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px', borderTop: '1px dashed var(--gray-300)', paddingTop: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge badge-green">
                    {insights.marketInsight.trendText === 'stable' ? '⚖️ Hold or List' : '📈 Recommended: List Now'}
                  </span>
                  <Link to="/farmer/create-listing" className="btn btn-sm btn-primary">Create Listing</Link>
                </div>
                <button
                  onClick={() => handleAskAI(insights.marketInsight.cropName, insights.marketInsight.marketName)}
                  className="btn btn-sm"
                  style={{ background: 'var(--green-50)', color: 'var(--green-800)', width: '100%', border: '1px solid var(--green-200)' }}
                >
                  Ask KrushiMitra AI for Deep-Dive →
                </button>
              </div>
            </div>
          )}

          {/* Planting Advisory */}
          {insights?.plantingAdvisory && (
            <div className="card" style={{ padding: 'var(--space-4)', border: '1px solid var(--border-color)', borderLeft: '4px solid var(--green-500)', transition: 'transform 0.2s, box-shadow 0.2s', background: '#f6fdf7' }} onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }} onMouseOut={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}>
              <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ background: 'var(--green-50)', padding: '8px', borderRadius: '50%', color: 'var(--green-600)', fontSize: '1.2rem', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>🌱</div>
                <div>
                  <h4 style={{ margin: '0 0 6px 0', fontSize: '1rem', color: 'var(--green-800)' }}>{insights.plantingAdvisory.season}</h4>
                  <p style={{ margin: '0 0 4px 0', fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-primary)' }}>
                    {insights.plantingAdvisory.suggestion}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {insights.plantingAdvisory.message}
                  </p>
                </div>
              </div>
            </div>
          )}


        </div>

        {/* Right Column: AI Insights & Navigation */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>

          <Link to="/farmer/market-prices" className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--space-4)', textDecoration: 'none', color: 'var(--text-primary)', border: '1px solid var(--border-color)', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'pointer' }} onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }} onMouseOut={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ background: 'var(--green-50)', padding: '10px', borderRadius: '50%', color: 'var(--green-700)', fontSize: '1.2rem', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>📊</div>
              <div>
                <h4 style={{ margin: 0, fontSize: '1.05rem' }}>Today's Market Prices</h4>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Live rates across APMCs</span>
              </div>
            </div>
            <span style={{ color: 'var(--green-600)', fontWeight: 'bold', fontSize: '1.2rem' }}>&rarr;</span>
          </Link>

          {/* Buyer Demand Alert */}
          {insights?.demandAlert && (
            <div className="card" style={{ padding: 'var(--space-4)', border: '1px solid var(--border-color)', borderLeft: '4px solid var(--orange-500)', transition: 'transform 0.2s, box-shadow 0.2s', background: '#fffcf9' }} onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }} onMouseOut={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}>
              <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ background: 'var(--orange-50)', padding: '8px', borderRadius: '50%', color: 'var(--orange-600)', fontSize: '1.2rem', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>🔥</div>
                <div>
                  <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', color: 'var(--orange-800)' }}>Buyer Demand Alert</h4>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    {insights.demandAlert.message}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Scheme Ticker */}
          {insights?.schemeTicker && (
            <Link to={insights.schemeTicker.link} className="card" style={{ display: 'block', textDecoration: 'none', padding: 'var(--space-4)', border: '1px solid var(--border-color)', borderLeft: '4px solid var(--blue-500)', transition: 'transform 0.2s, box-shadow 0.2s', background: '#f8fbff', cursor: 'pointer' }} onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }} onMouseOut={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{ background: '#e3f2fd', padding: '8px', borderRadius: '50%', color: 'var(--blue-600)', fontSize: '1.2rem', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>🏛️</div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', color: 'var(--blue-800)' }}>New Government Scheme</h4>
                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    {insights.schemeTicker.title}
                  </p>
                  <span style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--blue-600)' }}>
                    Read Details &rarr;
                  </span>
                </div>
              </div>
            </Link>
          )}

          {/* Weather Widget */}
          <WeatherWidget />
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card recent-activity">
        <h3 style={{ marginBottom: 'var(--space-4)' }}>Recent Activity</h3>
        <div className="activity-list">
          {notifications.length > 0 ? (
            notifications.map((item) => (
              <div key={item._id} className="activity-item">
                <span className="activity-icon">{getNotifIcon(item.type)}</span>
                <div className="activity-info">
                  <p className="activity-text">{item.message}</p>
                  <span className="activity-time">{getTimeAgo(item.createdAt)}</span>
                </div>
              </div>
            ))
          ) : (
            <div style={{ padding: 'var(--space-4)', textAlign: 'center', color: 'var(--text-secondary)' }}>
              No recent activity to show.
            </div>
          )}
        </div>
      </div>

      <AIChatbot 
        externalOpenState={isChatOpen} 
        externalPrompt={chatPrompt} 
        onCloseExternal={() => { setIsChatOpen(false); setChatPrompt(''); }}
      />

      {/* Custom Toast Notification */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: 'var(--green-800)',
          color: 'white',
          padding: '12px 24px',
          borderRadius: 'var(--radius-lg)',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontWeight: '500',
          animation: 'fadeInUp 0.3s ease-out'
        }}>
          ✅ {toastMessage}
        </div>
      )}

      {/* Watchlist Modal */}
      {showWatchlistModal && (
        <div className="modal-overlay" onClick={() => setShowWatchlistModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0 }}>➕ Add to Watchlist</h3>
              <button 
                className="close-btn" 
                onClick={() => setShowWatchlistModal(false)}
                style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '16px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Enter the name of a crop (like "Turmeric" or "Cotton") to tell the AI to prioritize finding market trends for it.
              </p>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Turmeric"
                value={watchlistInput}
                onChange={(e) => setWatchlistInput(e.target.value)}
                style={{ marginBottom: '16px' }}
                autoFocus
              />
              <button
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => handleToggleWatchlist(watchlistInput)}
              >
                Add Crop
              </button>

              {insights?.watchlist && insights.watchlist.length > 0 && (
                <div style={{ marginTop: '24px', borderTop: '1px solid var(--gray-200)', paddingTop: '16px' }}>
                  <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>Your Watchlist (Recommendations Based On):</h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {insights.watchlist.map((crop, idx) => (
                      <div key={idx} style={{ background: 'var(--green-50)', color: 'var(--green-800)', padding: '4px 10px', borderRadius: '16px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>{crop}</span>
                        <button 
                          onClick={() => handleToggleWatchlist(crop)}
                          style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '1.1rem', lineHeight: '1', padding: 0 }}
                          title={`Remove ${crop} from watchlist`}
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
