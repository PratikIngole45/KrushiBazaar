import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import WeatherWidget from '../../components/farmer/WeatherWidget';
import AIChatbot from '../../components/farmer/AIChatbot';
import FarmerStatDetailModal from '../../components/farmer/FarmerStatDetailModal';
import './FarmerDashboard.css';

export default function FarmerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // State for dynamic data
  const [stats, setStats] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [activeStatModal, setActiveStatModal] = useState(null);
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

        // Fetch data in parallel with fault tolerance
        const results = await Promise.allSettled([
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/analytics/farmer`, config),
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/notifications`, config),
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/market-prices?state=${encodeURIComponent(user?.state || 'Maharashtra')}`),
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/insights/dashboard`, config)
        ]);

        if (results[0].status === 'fulfilled') {
          setStats(results[0].value.data.summary);
          setAnalyticsData(results[0].value.data);
        }
        if (results[1].status === 'fulfilled') {
          setNotifications(results[1].value.data.slice(0, 5));
        }
        if (results[2].status === 'fulfilled') {
          setMarketPrices(results[2].value.data.slice(0, 4));
        }
        if (results[3].status === 'fulfilled') {
          setInsights(results[3].value.data);
        }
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
      case 'deal': return '🤝';
      case 'order_placed': return '📦';
      case 'order_update': return '🚚';
      case 'payment_received': return '💸';
      case 'system': return '📢';
      default: return '🔔';
    }
  };

  const getNotifColor = (type) => {
    switch (type) {
      case 'offer': return { bg: '#fef3c7', text: '#d97706' }; // Amber
      case 'message': return { bg: '#e0e7ff', text: '#4f46e5' }; // Indigo
      case 'alert': return { bg: '#fee2e2', text: '#dc2626' }; // Red
      case 'deal': 
      case 'order_placed': 
      case 'payment_received': return { bg: '#dcfce7', text: '#16a34a' }; // Green
      case 'order_update': return { bg: '#e0f2fe', text: '#0284c7' }; // Light Blue
      default: return { bg: '#f1f5f9', text: '#64748b' }; // Slate
    }
  };

  const getNotifTitle = (type) => {
    switch (type) {
      case 'offer': return 'New Offer';
      case 'message': return 'New Message';
      case 'alert': return 'Important Alert';
      case 'deal': return 'Deal Finalized';
      case 'order_placed': return 'New Order Received';
      case 'order_update': return 'Order Status Updated';
      case 'payment_received': return 'Payment Received';
      case 'system': return 'System Notification';
      default: return 'Notification';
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
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/farmer/offers" className="btn btn-outline" style={{ background: '#fff', borderRadius: '8px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            💰 View Offers
          </Link>
          <Link to="/farmer/create-listing" className="btn btn-primary" style={{ textDecoration: 'none' }}>
            ➕ Add Crop Listing
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-cards">
        <div 
          className="dash-stat-card stat-clickable"
          onClick={() => setActiveStatModal('active_listings')}
          title="Click to view all active crop listings"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="dash-stat-icon icon-gradient-green">🌾</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{stats?.activeListings || 0}</span>
            <span className="dash-stat-label">Active Listings</span>
          </div>
        </div>
        <div 
          className="dash-stat-card stat-clickable"
          onClick={() => setActiveStatModal('pending_offers')}
          title="Click to view pending society & buyer offers"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="dash-stat-icon icon-gradient-gold">💰</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{stats?.pendingOffers || 0}</span>
            <span className="dash-stat-label">Pending Offers</span>
          </div>
        </div>
        <div 
          className="dash-stat-card stat-clickable"
          onClick={() => setActiveStatModal('month_sales')}
          title="Click to view sales and delivered crops this month"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="dash-stat-icon icon-gradient-blue">💳</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">₹{((stats?.monthSales || 0) / 1000).toFixed(0)}K</span>
            <span className="dash-stat-label">This Month Sales</span>
          </div>
        </div>
        <div 
          className="dash-stat-card stat-clickable"
          onClick={() => setActiveStatModal('average_rating')}
          title="Click to view your ratings & customer reviews"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="dash-stat-icon icon-gradient-red">⭐</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{stats?.avgRating || '0.0'}</span>
            <span className="dash-stat-label">Average Rating</span>
          </div>
        </div>
      </div>

      {/* Quick Stats Section */}
      <div className="quick-stats-container">
        <div 
          className="quick-stat-item stat-clickable"
          onClick={() => setActiveStatModal('total_crops_sold')}
          title="Click to view all crops sold and their income breakdown"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="qs-icon">📦</div>
          <div className="qs-info">
            <span className="qs-label">Total Types of Crops Sold</span>
            <span className="qs-value">{stats?.distinctCropsSold || Object.keys(analyticsData?.details?.soldCrops?.groupedByCrop || {}).length || stats?.soldListings || 0}</span>
          </div>
        </div>
        <div 
          className="quick-stat-item stat-clickable"
          onClick={() => setActiveStatModal('total_earnings')}
          title="Click to view lifetime earnings and financial analytics"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="qs-icon">📈</div>
          <div className="qs-info">
            <span className="qs-label">Total Earnings</span>
            <span className="qs-value highlight">₹{(stats?.totalRevenue || 0).toLocaleString('en-IN')}</span>
          </div>
        </div>
        <div 
          className="quick-stat-item stat-clickable"
          onClick={() => setActiveStatModal('success_rate')}
          title="Click to view marketplace conversion and success rate calculation"
        >
          <span className="card-click-hint">View details ↗</span>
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
          {/* AI Recommendations (Market Trends) */}
          {insights?.marketInsights && insights.marketInsights.length > 0 && (
            <div className="ai-recommend-card card" style={{ padding: 'var(--space-4)', border: '1px solid var(--border-color)', background: '#fff', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--gray-200)', paddingBottom: '12px' }}>
                <div className="ai-badge" style={{ display: 'inline-block', background: 'var(--green-100)', color: 'var(--green-800)', padding: '6px 12px', borderRadius: '50px', fontWeight: 'bold', fontSize: '0.85rem' }}>
                  🤖 AI Market Insights
                </div>
                <button
                  onClick={() => setShowWatchlistModal(true)}
                  className="btn btn-sm btn-ghost"
                  style={{ color: 'var(--primary-dark)', fontWeight: '600' }}
                  title="Manage tracked crops"
                >
                  <span style={{ marginRight: '6px' }}>⚙️</span> Manage Tracked Crops
                </button>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {insights.marketInsights.map((insight, index) => (
                  <div key={index} style={{ border: '1px solid', borderColor: insight.isUp ? 'var(--green-200)' : 'var(--red-200)', borderRadius: '12px', padding: '16px', background: insight.isUp ? 'linear-gradient(to right, #f0fdf4, #ffffff)' : 'linear-gradient(to right, #fef2f2, #ffffff)', transition: 'transform 0.2s', cursor: 'default' }} onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseOut={(e) => e.currentTarget.style.transform = 'none'}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                      <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-primary)', fontWeight: '700' }}>{insight.title}</h3>
                      <button
                        onClick={() => handleToggleWatchlist(insight.cropName)}
                        className="btn btn-sm"
                        style={{ 
                          background: user?.marketWatchlist?.includes(insight.cropName) ? 'var(--gray-100)' : 'white', 
                          border: '1px solid',
                          borderColor: user?.marketWatchlist?.includes(insight.cropName) ? 'transparent' : 'var(--primary)', 
                          color: user?.marketWatchlist?.includes(insight.cropName) ? 'var(--gray-600)' : 'var(--primary-dark)', 
                          fontSize: '0.8rem', padding: '4px 10px', borderRadius: '50px', display: 'flex', alignItems: 'center', gap: '4px'
                        }}
                        title={user?.marketWatchlist?.includes(insight.cropName) ? `Stop tracking ${insight.cropName}` : `Track ${insight.cropName}`}
                      >
                        {user?.marketWatchlist?.includes(insight.cropName) ? <span>★ Tracked</span> : <span>☆ Track</span>}
                      </button>
                    </div>
                    <p style={{ margin: '0 0 16px 0', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.5' }}>
                      {insight.message}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                      <span className={`badge ${insight.isUp ? 'badge-green' : 'badge-red'}`} style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
                        {insight.trendText === 'stable' ? '⚖️ Hold or List' : (insight.isUp ? '📈 Recommended: List Now' : '📉 Warning: Prices Down')}
                      </span>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                          onClick={() => handleAskAI(insight.cropName, insight.marketName)}
                          className="btn btn-sm btn-outline"
                          style={{ borderColor: 'var(--gray-300)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}
                        >
                          🤖 Ask AI
                        </button>
                        {insight.isUp && (
                          <Link to="/farmer/create-listing" className="btn btn-sm btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px', boxShadow: '0 2px 4px rgba(34,197,94,0.3)' }}>
                            ➕ Add Crop
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: AI Insights & Navigation */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>

          {/* AI Disease Scanner CTA */}
          <div className="card" style={{ padding: 'var(--space-4)', border: '1px solid var(--border-color)', borderLeft: '4px solid #8b5cf6', background: '#f5f3ff', cursor: 'pointer', transition: 'transform 0.2s' }} onClick={() => { setChatPrompt('I want to check my crop for diseases using a photo.'); setIsChatOpen(true); }} onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseOut={(e) => e.currentTarget.style.transform = 'none'}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ background: '#ede9fe', padding: '8px', borderRadius: '50%', color: '#7c3aed', fontSize: '1.2rem', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🦠</div>
              <div>
                <h4 style={{ margin: 0, color: '#5b21b6', fontSize: '1rem' }}>AI Disease Scanner</h4>
              </div>
            </div>
            <p style={{ margin: '0 0 10px 0', fontSize: '0.85rem', color: '#4c1d95' }}>
              Got a sick plant? Upload a photo to the AI Assistant and get instant treatment recommendations!
            </p>
            <div style={{ color: '#6d28d9', fontSize: '0.85rem', fontWeight: 'bold' }}>
              Open Assistant &rarr;
            </div>
          </div>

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
            <div 
              className="card" 
              style={{ 
                padding: 'var(--space-4)', 
                border: '1px solid var(--border-color)', 
                borderLeft: '4px solid var(--orange-500)', 
                transition: 'transform 0.2s, box-shadow 0.2s', 
                background: '#fffcf9',
                cursor: 'pointer'
              }} 
              onClick={() => {
                if (insights?.demandAlert?.link) {
                  navigate(insights.demandAlert.link);
                } else {
                  navigate('/farmer/my-listings');
                }
              }}
              onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }} 
              onMouseOut={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}
            >
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{ background: 'var(--orange-50)', padding: '8px', borderRadius: '50%', color: 'var(--orange-600)', fontSize: '1.2rem', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>🔥</div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--orange-800)', fontWeight: '700' }}>
                      {insights.demandAlert.title || 'Buyer Demand Alert'}
                    </h4>
                  </div>
                  <p style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                    {insights.demandAlert.message}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#c2410c', fontWeight: '700', fontSize: '0.85rem' }}>
                    <span>{insights.demandAlert.actionText || 'View Details'}</span>
                    <span>&rarr;</span>
                  </div>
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

          {/* Planting Advisory (Replaced Weather Widget) */}
          {insights?.plantingAdvisory && (
            <div 
              className="card" 
              style={{ 
                padding: 'var(--space-4)', 
                border: '1px solid var(--border-color)', 
                borderLeft: '4px solid var(--green-500)', 
                transition: 'transform 0.2s, box-shadow 0.2s', 
                background: '#f6fdf7',
                cursor: 'pointer'
              }} 
              onClick={() => {
                handleAskAI(
                  insights.plantingAdvisory.topic || 'Rabi crop planning and seed selection', 
                  user?.district || user?.state || 'my district'
                );
              }}
              onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }} 
              onMouseOut={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}
            >
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{ background: 'var(--green-50)', padding: '8px', borderRadius: '50%', color: 'var(--green-600)', fontSize: '1.2rem', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>🌱</div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', color: 'var(--green-800)', fontWeight: '700' }}>
                    {insights.plantingAdvisory.season}
                  </h4>
                  <p style={{ margin: '0 0 4px 0', fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-primary)' }}>
                    {insights.plantingAdvisory.suggestion}
                  </p>
                  <p style={{ margin: '0 0 6px 0', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                    {insights.plantingAdvisory.message}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--green-700)', fontWeight: '700', fontSize: '0.85rem' }}>
                    <span>{insights.plantingAdvisory.actionText || 'Ask AI for Advice'}</span>
                    <span>&rarr;</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card recent-activity">
        <h3 style={{ marginBottom: 'var(--space-4)' }}>Recent Activity</h3>
        <div className="activity-list">
          {notifications.length > 0 ? (
            notifications.map((item) => (
              <div 
                key={item._id} 
                className="activity-item" 
                style={{ 
                  display: 'flex', alignItems: 'flex-start', padding: '16px', 
                  background: 'var(--bg-secondary)', borderRadius: '12px', 
                  marginBottom: '12px', border: '1px solid var(--gray-200)',
                  boxShadow: 'var(--shadow-sm)', transition: 'all 0.2s ease',
                  cursor: item.link ? 'pointer' : 'default'
                }}
                onClick={() => item.link && navigate(item.link)}
                onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}
                onMouseOut={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}
              >
                <div className="activity-icon-wrapper" style={{ 
                  background: getNotifColor(item.type).bg, 
                  color: getNotifColor(item.type).text,
                  width: '42px', height: '42px', borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.2rem', marginRight: '16px', flexShrink: 0
                }}>
                  {getNotifIcon(item.type)}
                </div>
                <div className="activity-info" style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '600', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.title || getNotifTitle(item.type)}
                    </h4>
                    <span className="activity-time" style={{ fontSize: '0.75rem', fontWeight: '500', color: 'var(--text-muted)', whiteSpace: 'nowrap', marginLeft: '10px' }}>
                      {getTimeAgo(item.createdAt)}
                    </span>
                  </div>
                  <p className="activity-text" style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                    {item.message}
                  </p>
                </div>
                {item.link && (
                  <div style={{ color: 'var(--green-500)', marginLeft: '15px', display: 'flex', alignItems: 'center', alignSelf: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                  </div>
                )}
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
                onKeyDown={(e) => { if (e.key === 'Enter') handleToggleWatchlist(watchlistInput); }}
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

      {/* Interactive Stat Detail Modal for all 7 Stat Cards */}
      <FarmerStatDetailModal
        isOpen={!!activeStatModal}
        type={activeStatModal}
        data={analyticsData?.details}
        summary={stats}
        onClose={() => setActiveStatModal(null)}
      />
    </div>
  );
}
