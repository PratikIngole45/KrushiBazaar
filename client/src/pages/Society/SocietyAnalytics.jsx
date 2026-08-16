import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './SocietyAnalytics.css';

export default function SocietyAnalytics() {
  const [timeRange, setTimeRange] = useState('month');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/analytics/society`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [timeRange]);

  const chartHeight = 200;
  
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div className="spinner" style={{ width: 40, height: 40, borderWidth: 4 }}></div>
      </div>
    );
  }

  const revenueData = data?.charts?.revenueData || [];
  const maxVal = revenueData.length > 0 ? Math.max(...revenueData.map(d => Math.max(d.revenue, d.cost))) : 1;
  const capacityData = data?.charts?.capacityData || [];

  return (
    <div className="analytics-container animate-fade-in-up">
      <div className="analytics-header">
        <h2>Society Financial & Operational Analytics</h2>
        <div className="analytics-controls">
          <select value={timeRange} onChange={(e) => setTimeRange(e.target.value)} className="time-select">
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="year">This Year</option>
          </select>
        </div>
      </div>

      <div className="stats-cards">
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-green">💰</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">₹{(data?.summary?.totalRevenue || 0).toLocaleString('en-IN')}</span>
            <span className="dash-stat-label">Total Revenue</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-red">📉</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">₹{(data?.summary?.procurementCost || 0).toLocaleString('en-IN')}</span>
            <span className="dash-stat-label">Procurement Cost</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-blue">📈</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{data?.summary?.marginPercentage || 0}%</span>
            <span className="dash-stat-label">Gross Margin</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon icon-gradient-gold">⏱️</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{data?.summary?.avgProcessingTime || 'N/A'}</span>
            <span className="dash-stat-label">Avg Processing Time</span>
          </div>
        </div>
      </div>

      <div className="charts-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem', marginTop: '2rem' }}>
        <div className="card">
          <h3>Revenue vs Cost (Cash Flow)</h3>
          <div className="chart-area" style={{ height: `${chartHeight}px`, display: 'flex', alignItems: 'flex-end', justifyItems: 'center', justifyContent: 'space-between', padding: '1rem', background: '#f8fafc', borderRadius: '8px' }}>
            {revenueData.map((data, index) => (
              <div key={index} className="chart-bar-group" style={{ display: 'flex', gap: '8px', height: '100%', alignItems: 'flex-end', flex: 1, justifyContent: 'center' }}>
                <div 
                  className="chart-bar" 
                  style={{ width: '40px', height: `${(data.revenue / maxVal) * 100}%`, background: 'var(--success)', borderRadius: '4px 4px 0 0' }}
                  title={`Revenue: ₹${data.revenue}`}
                ></div>
                <div 
                  className="chart-bar" 
                  style={{ width: '40px', height: `${(data.cost / maxVal) * 100}%`, background: 'var(--error)', borderRadius: '4px 4px 0 0' }}
                  title={`Cost: ₹${data.cost}`}
                ></div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '1rem', color: 'var(--text-secondary)' }}>
            {revenueData.map((data, index) => <span key={index}>{data.label}</span>)}
          </div>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', justifyContent: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><div style={{width: '12px', height: '12px', background: 'var(--success)'}}></div> Revenue</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><div style={{width: '12px', height: '12px', background: 'var(--error)'}}></div> Procurement Cost</span>
          </div>
        </div>

        <div className="card">
          <h3>Warehouse Capacity Utilization</h3>
          <div className="capacity-bars" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
            {capacityData.map((data, index) => (
              <div key={index} className="capacity-row">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>{data.crop}</span>
                  <span style={{ color: data.usage > 85 ? 'var(--error)' : 'var(--text-secondary)' }}>{data.usage}% Full</span>
                </div>
                <div style={{ height: '12px', background: 'var(--gray-200)', borderRadius: '6px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${data.usage}%`, background: data.usage > 85 ? 'var(--error)' : data.color, borderRadius: '6px', transition: 'width 1s ease-in-out' }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
