import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  LineChart, Line, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import './BuyerAnalytics.css'; // Added import for styling

const COLORS = ['#1e88e5', '#43a047', '#fdd835', '#e53935'];

export default function BuyerAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/analytics/buyer`, {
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

  return (
    <div className="analytics-page animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">📈 Purchase Analytics</h1>
        <p className="page-subtitle">Track your sourcing efficiency and spending</p>
      </div>

      <div className="stats-cards">
        <div className="dash-stat-card">
          <div className="stat-icon-wrapper purchases">
            🛒
          </div>
          <div className="dash-stat-info">
            <span className="dash-stat-label">Successful Purchases</span>
            <span className="dash-stat-value">{summary.acceptedOffers}</span>
          </div>
        </div>
        
        <div className="dash-stat-card">
          <div className="stat-icon-wrapper spent">
            💰
          </div>
          <div className="dash-stat-info">
            <span className="dash-stat-label">Total Spent</span>
            <span className="dash-stat-value">₹{summary.totalSpent.toLocaleString('en-IN')}</span>
          </div>
        </div>

        <div className="dash-stat-card">
          <div className="stat-icon-wrapper rate">
            🎯
          </div>
          <div className="dash-stat-info">
            <span className="dash-stat-label">Offer Success Rate</span>
            <span className="dash-stat-value" style={{ color: 'var(--green-600)' }}>
              {summary.successRate}%
            </span>
          </div>
        </div>
      </div>

      <div className="charts-grid">
        
        {/* Spending History */}
        <div className="chart-card">
          <h3>📊 Monthly Spending vs Savings</h3>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.spendingHistory} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSpent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1e88e5" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#1e88e5" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorSaved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" stroke="#9ca3af" axisLine={false} tickLine={false} dy={10} />
                <YAxis stroke="#9ca3af" axisLine={false} tickLine={false} tickFormatter={(value) => `₹${value/1000}k`} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} formatter={(value) => `₹${value.toLocaleString('en-IN')}`} />
                <Area type="monotone" dataKey="spent" name="Spent" stroke="#1e88e5" strokeWidth={3} fillOpacity={1} fill="url(#colorSpent)" />
                <Area type="monotone" dataKey="saved" name="Savings (Negotiated)" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorSaved)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Purchases By Category */}
        <div className="chart-card">
          <h3>📦 Purchases by Category</h3>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.purchasesByCategory}
                  cx="50%"
                  cy="50%"
                  innerRadius={70} /* Make it a beautiful donut chart instead of pie */
                  outerRadius={120}
                  dataKey="value"
                  paddingAngle={5}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {charts.purchasesByCategory.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}
