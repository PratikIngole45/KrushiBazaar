import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import CropAlertsPanel from '../../components/buyer/CropAlertsPanel';
import './BuyerDashboard.css';
import '../Farmer/FarmerDashboard.css';

export default function BuyerDashboard() {
  const { user, socket } = useAuth();
  const [stats, setStats] = useState({
    activeOrders: 0,
    completedOrders: 0,
    totalSpent: 0
  });
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = user?.token;
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/analytics/buyer`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setStats(res.data.summary);
      } catch (err) {
        console.error('Failed to load buyer stats', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [user]);

  useEffect(() => {
    if (!socket) return;
    
    const handleOrderEvent = (order) => {
      setNotifications(prev => [
        { icon: '🛒', text: `Order update for ${order.cropListingId?.cropName || 'Crop'}: ${order.status.replace(/_/g, ' ')}`, time: 'Just now' },
        ...prev
      ].slice(0, 5)); // keep last 5
      
      // Update stats optimistically
      setStats(prevStats => ({
        ...prevStats,
        activeOrders: order.status === 'placed' || order.status === 'society_accepted' || order.status === 'transport_assigned' || order.status === 'in_transit' ? prevStats.activeOrders + 1 : prevStats.activeOrders
      }));
    };

    socket.on('new_order', handleOrderEvent);
    socket.on('order_updated', handleOrderEvent);

    return () => {
      socket.off('new_order', handleOrderEvent);
      socket.off('order_updated', handleOrderEvent);
    };
  }, [socket]);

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
            <span className="dash-stat-value">{loading ? '...' : stats.activeOrders}</span>
            <span className="dash-stat-label">Active Orders</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-green">✅</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{loading ? '...' : stats.completedOrders}</span>
            <span className="dash-stat-label">Total Purchases</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-gold">💳</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">₹{loading ? '...' : (stats.totalSpent / 1000).toFixed(0)}K</span>
            <span className="dash-stat-label">Total Spending</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-red">⭐</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{loading ? '...' : stats.totalOrders}</span>
            <span className="dash-stat-label">Total Orders Placed</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-4)' }}>🔔 Recent Notifications</h3>
          <div className="activity-list">
            {notifications.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center', padding: '1rem 0' }}>No recent notifications.</p>
            ) : (
              notifications.map((item, i) => (
                <div key={i} className="activity-item">
                  <span className="activity-icon">{item.icon}</span>
                  <div className="activity-info">
                    <p className="activity-text">{item.text}</p>
                    <span className="activity-time">{item.time}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-4)' }}>⚡ Quick Actions</h3>
          <div className="quick-actions-grid">
            <Link to="/buyer/marketplace" className="quick-action-btn">
              <span>🔍</span>
              <span>Browse Crops</span>
            </Link>
            <Link to="/buyer/orders" className="quick-action-btn">
              <span>📦</span>
              <span>My Orders</span>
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
