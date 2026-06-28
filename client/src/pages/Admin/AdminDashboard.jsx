import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './AdminDashboard.css';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setStats(res.data);
      } catch (error) {
        console.error('Failed to fetch admin stats', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);



  if (loading) return <div className="spinner" style={{ margin: '40px auto' }}></div>;
  if (!stats) return <div className="card">Failed to load system stats.</div>;

  return (
    <div className="admin-dashboard animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 className="page-title">🛡️ System Administration</h1>
          <p className="page-subtitle">Welcome back, {user?.name}. Here is the platform health overview.</p>
        </div>
      </div>

      <div className="stats-cards">
        <div className="dash-stat-card card">
          <div className="dash-stat-icon icon-gradient-blue">👥</div>
          <div className="dash-stat-content">
            <div className="dash-stat-info">
              <span className="dash-stat-value">{stats.totalUsers}</span>
              <span className="dash-stat-label">Total Users</span>
            </div>
            <div className="stat-subtext">
              <span>Farmers: {stats.totalFarmers}</span>
              <span>Buyers: {stats.totalBuyers}</span>
            </div>
          </div>
        </div>
        <div className="dash-stat-card card">
          <div className="dash-stat-icon icon-gradient-green">🌾</div>
          <div className="dash-stat-content">
            <div className="dash-stat-info">
              <span className="dash-stat-value">{stats.activeListings}</span>
              <span className="dash-stat-label">Active Listings</span>
            </div>
          </div>
        </div>
        <div className="dash-stat-card card">
          <div className="dash-stat-icon icon-gradient-gold">💳</div>
          <div className="dash-stat-content">
            <div className="dash-stat-info">
              <span className="dash-stat-value">₹{stats.totalVolume.toLocaleString('en-IN')}</span>
              <span className="dash-stat-label">Total Volume Traded</span>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--space-6)' }}>
        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-5)' }}>Quick Actions</h3>
          <div className="quick-actions-list">
            <Link to="/admin/users" className="btn btn-outline" style={{ justifyContent: 'flex-start' }}>
              👥 Manage Users
            </Link>
            <button className="btn btn-outline" style={{ justifyContent: 'flex-start' }} disabled>
              🌾 Manage Listings (Coming Soon)
            </button>
            <button className="btn btn-outline" style={{ justifyContent: 'flex-start' }} disabled>
              🏛️ Manage Govt Schemes (Coming Soon)
            </button>
          </div>
        </div>

        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-5)' }}>System Status</h3>
          <ul className="status-list">
            <li className="status-item">
              <span>Database Connection</span>
              <span className="status-badge status-healthy">Healthy ✅</span>
            </li>
            <li className="status-item">
              <span>Weather API</span>
              <span className="status-badge status-healthy">Connected ✅</span>
            </li>
            <li className="status-item">
              <span>Payment Gateway</span>
              <span className="status-badge status-healthy">Active ✅</span>
            </li>
          </ul>
        </div>
      </div>

    </div>
  );
}
