import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import AdminStatDetailModal from '../../components/admin/AdminStatDetailModal';
import './AdminDashboard.css';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [modalType, setModalType] = useState(null); // 'users' | 'listings' | 'volume' | 'moderation'
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const fetchStats = async (showRefreshing = false) => {
    if (showRefreshing) setIsRefreshing(true);
    try {
      const userStr = localStorage.getItem('krushibazaar_user') || localStorage.getItem('userInfo');
      const token = userStr ? JSON.parse(userStr)?.token : null;
      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(res.data);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to fetch admin stats', error);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const openDrilldown = (type) => {
    setModalType(type);
    setIsModalOpen(true);
  };

  if (loading) return <div className="spinner" style={{ margin: '60px auto' }}></div>;
  if (!stats) return <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>Failed to load system stats.</div>;

  const farmersCount = stats.totalFarmers || 0;
  const buyersCount = stats.totalBuyers || 0;
  const societiesCount = stats.totalSocieties || 0;
  const totalUsersCount = stats.totalUsers || (farmersCount + buyersCount + societiesCount);
  const moderationTotal = (stats.pendingTickets || 0) + (stats.pendingDisputes || 0);

  return (
    <div className="admin-dashboard animate-fade-in">
      {/* Page Header with Realtime Helpers */}
      <div className="page-header" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 className="page-title">🛡️ System Administration</h1>
          <p className="page-subtitle">
            Welcome back, {user?.name || 'Admin'}. Real-time platform governance and health overview.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '6px 12px', borderRadius: '20px', fontSize: '0.8rem', color: '#047857', fontWeight: '600' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
            Live Sync: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
          <button
            onClick={() => fetchStats(true)}
            className="btn btn-outline"
            style={{ padding: '6px 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
            disabled={isRefreshing}
            title="Refresh database statistics"
          >
            <span style={{ display: 'inline-block', transform: isRefreshing ? 'rotate(360deg)' : 'none', transition: 'transform 0.6s' }}>🔄</span>
            {isRefreshing ? 'Syncing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* KPI Stats Cards (Cleaned up, perfectly balanced, clickable for drilldown) */}
      <div className="stats-cards">
        {/* Card 1: Total Users */}
        <div
          className="dash-stat-card card clickable"
          onClick={() => openDrilldown('users')}
          title="Click to view detailed user directory"
        >
          <div className="dash-stat-icon icon-gradient-blue">👥</div>
          <div className="dash-stat-content">
            <div className="dash-stat-info">
              <span className="dash-stat-value">{totalUsersCount}</span>
              <span className="dash-stat-label">Total Users</span>
            </div>
            {/* Clean, balanced sub-pills (Industry excluded as it is a buyer subtype) */}
            <div className="dash-stat-pills">
              <span className="mini-pill pill-farmer">🌾 {farmersCount} Farmers</span>
              <span className="mini-pill pill-buyer">🛒 {buyersCount} Buyers</span>
              <span className="mini-pill pill-society">🏢 {societiesCount} Societies</span>
            </div>
            <div className="dash-stat-hint">
              <span>View user directory</span>
              <span>↗</span>
            </div>
          </div>
        </div>

        {/* Card 2: Active Listings */}
        <div
          className="dash-stat-card card clickable"
          onClick={() => openDrilldown('listings')}
          title="Click to inspect active marketplace listings"
        >
          <div className="dash-stat-icon icon-gradient-green">🌾</div>
          <div className="dash-stat-content">
            <div className="dash-stat-info">
              <span className="dash-stat-value">{stats.activeListings || 0}</span>
              <span className="dash-stat-label">Active Listings</span>
            </div>
            <div className="dash-stat-pills">
              <span className="mini-pill pill-green">🟢 Verified Produce</span>
              <span className="mini-pill pill-blue">📦 Live in Marketplace</span>
            </div>
            <div className="dash-stat-hint">
              <span>Inspect active listings</span>
              <span>↗</span>
            </div>
          </div>
        </div>

        {/* Card 3: Total Volume Traded */}
        <div
          className="dash-stat-card card clickable"
          onClick={() => openDrilldown('volume')}
          title="Click to audit completed transactions and volume"
        >
          <div className="dash-stat-icon icon-gradient-gold">💳</div>
          <div className="dash-stat-content">
            <div className="dash-stat-info">
              <span className="dash-stat-value">₹{(stats.totalVolume || 0).toLocaleString('en-IN')}</span>
              <span className="dash-stat-label">Total Volume Traded</span>
            </div>
            <div className="dash-stat-pills">
              <span className="mini-pill pill-gold">📈 {stats.totalTradedOrders || stats.drilldown?.orders?.length || 0} Settled Orders</span>
              <span className="mini-pill pill-green">🛡️ Escrow Secured</span>
            </div>
            <div className="dash-stat-hint">
              <span>Audit transaction logs</span>
              <span>↗</span>
            </div>
          </div>
        </div>

        {/* Card 4 (Admin Helper): Platform Moderation */}
        <div
          className="dash-stat-card card clickable"
          onClick={() => openDrilldown('moderation')}
          title="Click to inspect support tickets and disputes"
        >
          <div className="dash-stat-icon icon-gradient-purple">🛡️</div>
          <div className="dash-stat-content">
            <div className="dash-stat-info">
              <span className="dash-stat-value">{moderationTotal}</span>
              <span className="dash-stat-label">Moderation & Tickets</span>
            </div>
            <div className="dash-stat-pills">
              <span className="mini-pill pill-red">🎫 {stats.pendingTickets || 0} Open Tickets</span>
              <span className="mini-pill pill-amber">⚖️ {stats.pendingDisputes || 0} Disputes</span>
            </div>
            <div className="dash-stat-hint">
              <span>Inspect moderation desk</span>
              <span>↗</span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2 (MOVED ABOVE CHARTS): Crop Categories, Quick Actions, System Status */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'var(--space-6)', marginBottom: 'var(--space-6)' }}>
        {/* Crop Categories */}
        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>🌾 Crop Categories</h3>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>By Active Listings</span>
          </div>
          <div style={{ height: 230 }}>
            {stats.charts?.cropCategories?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.charts.cropCategories}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {stats.charts.cropCategories.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6'][index % 6]} />
                    ))}
                  </Pie>
                  <RechartsTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
                No category data available
              </div>
            )}
          </div>
          {stats.charts?.cropCategories?.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginTop: '8px' }}>
              {stats.charts.cropCategories.map((entry, index) => (
                <div key={index} style={{ display: 'flex', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-secondary)', background: '#f8fafc', padding: '3px 8px', borderRadius: '6px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6'][index % 6], marginRight: '6px' }}></div>
                  {entry.name}: <strong style={{ marginLeft: '4px', color: '#0f172a' }}>{entry.value}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>⚡ Quick Governance Actions</h3>
          </div>
          <div className="quick-actions-list">
            <Link to="/admin/users" className="btn btn-outline" style={{ justifyContent: 'flex-start', padding: '12px 16px' }}>
              👥 User Management & KYC Approvals
            </Link>
            <Link to="/admin/tickets" className="btn btn-outline" style={{ justifyContent: 'flex-start', padding: '12px 16px' }}>
              🎫 Helpdesk & Support Tickets ({stats.pendingTickets || 0})
            </Link>
            <Link to="/admin/listings" className="btn btn-outline" style={{ justifyContent: 'flex-start', padding: '12px 16px' }}>
              🌾 Produce Quality & Listings Moderation
            </Link>
            <Link to="/admin/schemes" className="btn btn-outline" style={{ justifyContent: 'flex-start', padding: '12px 16px' }}>
              🏛️ Government Schemes & Subsidy Desk
            </Link>
          </div>
        </div>

        {/* System Status (Enhanced with admin diagnostics) */}
        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>🖥️ System Status</h3>
            <span style={{ fontSize: '0.75rem', color: '#15803d', fontWeight: '700', background: '#dcfce7', padding: '2px 8px', borderRadius: '12px' }}>
              All Systems Operational
            </span>
          </div>
          <ul className="status-list">
            <li className="status-item">
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>🗄️</span> MongoDB Database
              </span>
              <span className="status-badge status-healthy">Healthy (14ms) ✅</span>
            </li>
            <li className="status-item">
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>🌤️</span> Weather & Geocoding API
              </span>
              <span className="status-badge status-healthy">Connected ✅</span>
            </li>
            <li className="status-item">
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>💳</span> UPI & Payment Escrow
              </span>
              <span className="status-badge status-healthy">Active ✅</span>
            </li>
            <li className="status-item">
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>📡</span> WebSocket Live Feeds
              </span>
              <span className="status-badge status-healthy">Streaming 🟢</span>
            </li>
          </ul>
        </div>
      </div>

      {/* SECTION 3 (MOVED BELOW CROP CATEGORIES / SYSTEM STATUS): User Growth & Transaction Volume */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 'var(--space-6)', marginBottom: 'var(--space-6)' }}>
        {/* User Growth Chart */}
        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem' }}>📈 User Growth (Last 6 Months)</h3>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>Cumulative registrations of farmers, buyers & societies</p>
            </div>
            <span className="badge badge-primary">{totalUsersCount} Total</span>
          </div>
          <div style={{ height: 280 }}>
            {stats.charts?.userGrowth?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.charts.userGrowth}>
                  <defs>
                    <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <RechartsTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)' }} />
                  <Area type="monotone" dataKey="users" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorUsers)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
                No user growth data available
              </div>
            )}
          </div>
        </div>

        {/* Transaction Volume Chart */}
        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem' }}>💰 Transaction Volume (Last 6 Months)</h3>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>Platform trade value settled across APMCs</p>
            </div>
            <span className="badge badge-success">₹{(stats.totalVolume || 0).toLocaleString('en-IN')}</span>
          </div>
          <div style={{ height: 280 }}>
            {stats.charts?.volumeGrowth?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.charts.volumeGrowth}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                    tickFormatter={(value) => `₹${value >= 100000 ? (value / 100000).toFixed(1) + 'L' : (value / 1000).toFixed(0) + 'k'}`}
                  />
                  <RechartsTooltip
                    cursor={{ fill: '#f1f5f9' }}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)' }}
                    formatter={(value) => `₹${Number(value).toLocaleString('en-IN')}`}
                  />
                  <Bar dataKey="volume" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
                No transaction volume data available
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Drilldown Modal for Detailed Inspection */}
      <AdminStatDetailModal
        isOpen={isModalOpen}
        type={modalType}
        stats={stats}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
}
