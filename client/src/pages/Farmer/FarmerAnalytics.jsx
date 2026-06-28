import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const COLORS = ['#2e7d32', '#f57c00', '#1e88e5', '#8e24aa'];

export default function FarmerAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/analytics/farmer`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setData(res.data);
      } catch (error) {
        console.error('Failed to fetch analytics', error);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) return <div className="spinner" style={{ margin: '40px auto' }}></div>;
  if (!data) return <div className="card">Failed to load analytics data.</div>;

  const { summary, charts } = data;

  const listingStatusData = [
    { name: 'Active', value: summary.activeListings },
    { name: 'Sold', value: summary.soldListings },
    { name: 'Expired/Other', value: summary.totalListings - summary.activeListings - summary.soldListings }
  ];

  return (
    <div className="analytics-page animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">📈 Farm Analytics</h1>
        <p className="page-subtitle">Track your sales performance and business growth</p>
      </div>

      <div className="stats-cards" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="dash-stat-card card">
          <div className="dash-stat-info">
            <span className="dash-stat-value">{summary.totalListings}</span>
            <span className="dash-stat-label">Total Listings</span>
          </div>
        </div>
        <div className="dash-stat-card card">
          <div className="dash-stat-info">
            <span className="dash-stat-value">{summary.soldListings}</span>
            <span className="dash-stat-label">Deals Closed</span>
          </div>
        </div>
        <div className="dash-stat-card card">
          <div className="dash-stat-info">
            <span className="dash-stat-value">₹{summary.totalRevenue.toLocaleString('en-IN')}</span>
            <span className="dash-stat-label">Total Revenue</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 'var(--space-6)' }}>
        
        {/* Revenue Chart */}
        <div className="card">
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Revenue Trend</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.revenueHistory}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                <XAxis dataKey="name" stroke="#888" />
                <YAxis stroke="#888" tickFormatter={(value) => `₹${value/1000}k`} />
                <Tooltip formatter={(value) => `₹${value}`} />
                <Legend />
                <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#2e7d32" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="target" name="Target" stroke="#f57c00" strokeWidth={2} strokeDasharray="5 5" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Listing Status Pie */}
        <div className="card">
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Listing Status Overview</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={listingStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {listingStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Crops */}
        <div className="card">
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Top Selling Crops</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.topCrops} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eee" />
                <XAxis type="number" stroke="#888" />
                <YAxis dataKey="name" type="category" stroke="#888" width={80} />
                <Tooltip />
                <Bar dataKey="value" name="Sales (%)" fill="#1e88e5" radius={[0, 4, 4, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Rating Trend */}
        <div className="card">
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Average Rating Trend</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.ratingTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                <XAxis dataKey="name" stroke="#888" />
                <YAxis stroke="#888" domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} />
                <Tooltip />
                <Line type="monotone" dataKey="rating" name="Rating" stroke="#f57c00" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}
