import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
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
            <div className="stat-subtext" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <span>Farmers: {stats.totalFarmers}</span>
              <span>Buyers: {stats.totalBuyers}</span>
              <span>Societies: {stats.totalSocieties}</span>
              <span>Industries: {stats.totalIndustries}</span>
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: 'var(--space-6)', marginBottom: 'var(--space-6)' }}>
        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-5)' }}>User Growth (Last 6 Months)</h3>
          <div style={{ height: 300 }}>
            {stats.charts?.userGrowth?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.charts.userGrowth}>
                  <defs>
                    <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} />
                  <RechartsTooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)'}} />
                  <Area type="monotone" dataKey="users" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorUsers)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)'}}>No data available</div>
            )}
          </div>
        </div>

        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-5)' }}>Transaction Volume (Last 6 Months)</h3>
          <div style={{ height: 300 }}>
            {stats.charts?.volumeGrowth?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.charts.volumeGrowth}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} tickFormatter={(value) => `₹${value/1000}k`} />
                  <RechartsTooltip cursor={{fill: '#f3f4f6'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)'}} formatter={(value) => `₹${value}`} />
                  <Bar dataKey="volume" fill="#eab308" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)'}}>No data available</div>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-6)' }}>
        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-5)' }}>Crop Categories</h3>
          <div style={{ height: 250 }}>
            {stats.charts?.cropCategories?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.charts.cropCategories}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {stats.charts.cropCategories.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899'][index % 5]} />
                    ))}
                  </Pie>
                  <RechartsTooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)'}} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)'}}>No data available</div>
            )}
          </div>
          {stats.charts?.cropCategories?.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center', marginTop: '10px' }}>
              {stats.charts.cropCategories.map((entry, index) => (
                <div key={index} style={{ display: 'flex', alignItems: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899'][index % 5], marginRight: '5px' }}></div>
                  {entry.name}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-5)' }}>Quick Actions</h3>
          <div className="quick-actions-list">
            <Link to="/admin/users" className="btn btn-outline" style={{ justifyContent: 'flex-start' }}>
              👥 Manage Users
            </Link>
            <Link to="/admin/tickets" className="btn btn-outline" style={{ justifyContent: 'flex-start' }}>
              🎫 Support Tickets
            </Link>
            <Link to="/admin/listings" className="btn btn-outline" style={{ justifyContent: 'flex-start' }}>
              🌾 Manage Listings
            </Link>
            <Link to="/admin/schemes" className="btn btn-outline" style={{ justifyContent: 'flex-start' }}>
              🏛️ Manage Govt Schemes
            </Link>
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
