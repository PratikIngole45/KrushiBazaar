import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import './FarmerAnalytics.css';

const COLORS = ['#3b82f6', '#22c55e', '#64748b'];

const CustomTooltip = ({ active, payload, label, formatter, labelPrefix = '' }) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-tooltip">
        <div className="label">{labelPrefix}{label}</div>
        {payload.map((pld, index) => (
          <p key={index} style={{ color: pld.color }}>
            {pld.name}: {formatter ? formatter(pld.value) : pld.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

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

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }}></div>
      </div>
    );
  }
  
  if (!data) return <div className="card">Failed to load analytics data.</div>;

  const { summary, charts } = data;

  const listingStatusData = [
    { name: 'Active', value: summary.activeListings },
    { name: 'Sold', value: summary.soldListings },
    { name: 'Expired/Other', value: summary.totalListings - summary.activeListings - summary.soldListings }
  ].filter(item => item.value > 0);

  return (
    <div className="analytics-page animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">📈 Farm Analytics</h1>
        <p className="page-subtitle">Track your sales performance and business growth</p>
      </div>

      <div className="stats-cards">
        <div className="dash-stat-card">
          <div className="dash-stat-info">
            <span className="dash-stat-value">{summary.totalListings}</span>
            <span className="dash-stat-label">Total Listings</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-info">
            <span className="dash-stat-value">{summary.soldListings}</span>
            <span className="dash-stat-label">Deals Closed</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-info">
            <span className="dash-stat-value">₹{summary.totalRevenue.toLocaleString('en-IN')}</span>
            <span className="dash-stat-label">Total Revenue</span>
          </div>
        </div>
      </div>

      <div className="charts-grid">
        
        {/* Revenue Chart */}
        <div className="chart-card">
          <h3>Revenue Trend</h3>
          {charts.revenueHistory.reduce((a, b) => a + b.revenue, 0) === 0 ? (
            <div className="empty-chart-state">
              <span style={{ fontSize: '2.5rem' }}>📊</span>
              <p>No revenue data yet this year.</p>
            </div>
          ) : (
            <div style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.revenueHistory} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.06)" />
                  <XAxis dataKey="name" stroke="#94a3b8" tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} dy={10} />
                  <YAxis stroke="#94a3b8" tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(value) => value >= 1000 ? `₹${value/1000}k` : `₹${value}`} dx={-10} />
                  <Tooltip content={<CustomTooltip formatter={(value) => `₹${value.toLocaleString('en-IN')}`} />} />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#3b82f6" strokeWidth={4} dot={{ r: 5, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 8 }} animationDuration={1500} />
                  <Line type="monotone" dataKey="target" name="Target" stroke="#cbd5e1" strokeWidth={2} strokeDasharray="5 5" dot={false} activeDot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Listing Status Pie */}
        <div className="chart-card">
          <h3>Listing Status Overview</h3>
          {listingStatusData.length === 0 ? (
            <div className="empty-chart-state">
              <span style={{ fontSize: '2.5rem' }}>🥧</span>
              <p>No listings to analyze.</p>
            </div>
          ) : (
            <div style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <Pie
                    data={listingStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    animationDuration={1500}
                    label={({ name, percent }) => percent > 0.05 ? `${name} ${(percent * 100).toFixed(0)}%` : null}
                    labelLine={false}
                  >
                    {listingStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Top Crops */}
        <div className="chart-card">
          <h3>Top Selling Crops</h3>
          {charts.topCrops.length === 0 ? (
            <div className="empty-chart-state">
              <span style={{ fontSize: '2.5rem' }}>🌾</span>
              <p>No crop sales data available.</p>
            </div>
          ) : (
            <div style={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.topCrops} layout="vertical" margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(0,0,0,0.06)" />
                  <XAxis type="number" stroke="#94a3b8" tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(value) => value >= 1000 ? `₹${value/1000}k` : `₹${value}`} />
                  <YAxis dataKey="name" type="category" stroke="#94a3b8" tick={{ fill: '#334155', fontWeight: 600 }} width={80} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip formatter={(value) => `₹${value.toLocaleString('en-IN')}`} />} cursor={{ fill: 'rgba(0,0,0,0.02)' }} />
                  <Bar dataKey="value" name="Revenue" fill="#22c55e" radius={[0, 6, 6, 0]} barSize={24} animationDuration={1500} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Rating Trend */}
        <div className="chart-card">
          <h3>Average Rating Trend</h3>
          <div style={{ height: 320 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.ratingTrend} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.06)" />
                <XAxis dataKey="name" stroke="#94a3b8" tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} dy={10} />
                <YAxis stroke="#94a3b8" tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} domain={[3, 5]} ticks={[3, 4, 5]} dx={-10} />
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(0,0,0,0.1)', strokeWidth: 1 }} />
                <Line type="monotone" dataKey="rating" name="Rating" stroke="#f59e0b" strokeWidth={4} dot={{ r: 5, strokeWidth: 2, fill: '#fff' }} activeDot={{ r: 8 }} animationDuration={1500} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}
