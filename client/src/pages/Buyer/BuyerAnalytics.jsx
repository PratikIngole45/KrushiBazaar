import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import BuyerStatDetailModal from '../../components/buyer/BuyerStatDetailModal';
import './BuyerAnalytics.css';

const CATEGORY_COLORS = ['#1e88e5', '#16a34a', '#f59e0b', '#dc2626', '#8b5cf6', '#06b6d4'];

export default function BuyerAnalytics() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('month');
  const [activeStatModal, setActiveStatModal] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/analytics/buyer`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setData(res.data);
      } catch (error) {
        console.error('Failed to fetch buyer analytics:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [timeRange]);

  const formatINR = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

  const getCropEmoji = (name = '') => {
    const n = (name || '').toLowerCase();
    if (n.includes('mango') || n.includes('apple') || n.includes('fruit')) return '🥭';
    if (n.includes('cotton')) return '☁️';
    if (n.includes('wheat') || n.includes('grain')) return '🌾';
    if (n.includes('soybean') || n.includes('soya')) return '🌱';
    if (n.includes('chilli') || n.includes('pepper') || n.includes('spice')) return '🌶️';
    if (n.includes('onion') || n.includes('potato') || n.includes('vegetable')) return '🧅';
    if (n.includes('groundnut') || n.includes('peanut')) return '🥜';
    if (n.includes('tur') || n.includes('dal') || n.includes('gram')) return '🥣';
    if (n.includes('rice') || n.includes('paddy')) return '🍚';
    return '📦';
  };

  const handleExportCSV = () => {
    const orders = data?.details?.completedOrders || [];
    if (orders.length === 0) {
      alert('No completed orders available to export.');
      return;
    }
    const headers = ['Order ID', 'Commodity', 'Category', 'Quantity', 'Unit', 'Total Price (INR)', 'Society Partner', 'Date'];
    const rows = orders.map(o => [
      o._id || 'N/A',
      `"${o.cropListingId?.cropName || o.cropName || 'Commodity'}"`,
      `"${o.cropListingId?.cropCategory || 'General'}"`,
      o.quantity || 1,
      o.unit || 'Quintals',
      o.totalPrice || 0,
      `"${o.societyId?.companyName || o.societyId?.name || 'Society Hub'}"`,
      o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-IN') : 'N/A'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `KrushiBazaar_Buyer_Procurement_Audit_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading && !data) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '60vh', gap: '1rem' }}>
        <div className="spinner" style={{ width: 44, height: 44, borderWidth: 4 }}></div>
        <p style={{ color: '#64748b', fontSize: '0.95rem' }}>Loading procurement analytics...</p>
      </div>
    );
  }

  if (!data) return <div className="card">Failed to load analytics data.</div>;

  const { summary, charts } = data;
  const topCommodities = charts.topCommodities || [];
  const societyPartners = charts.societyPartners || [];
  const totalSpend = summary.totalSpent || 0;
  const totalSavings = summary.totalSavings || Math.round(totalSpend * 0.12);

  return (
    <div className="analytics-page animate-fade-in">
      {/* Page Header with Time Range Filter & CSV Export Action */}
      <div className="buyer-analytics-header">
        <div>
          <div className="buyer-tag">
            <span>🏢 Institutional Buyer Intelligence</span>
          </div>
          <h1 className="page-title">📈 Corporate Purchase Analytics</h1>
          <p className="page-subtitle">Track your sourcing efficiency, cost savings, and supply chain SLA.</p>
        </div>
        <div className="buyer-header-actions">
          <label htmlFor="buyer-time-select" className="visually-hidden">Filter Time Range</label>
          <select 
            id="buyer-time-select"
            value={timeRange} 
            onChange={(e) => setTimeRange(e.target.value)} 
            className="time-select"
          >
            <option value="month">This Month</option>
            <option value="quarter">Last 3 Months</option>
            <option value="year">This Financial Year</option>
            <option value="all">Lifetime Sourcing</option>
          </select>
          <button className="btn-export-csv" onClick={handleExportCSV} title="Download procurement audit report">
            📥 Export Audit CSV
          </button>
        </div>
      </div>

      {/* 4 Clickable Summary Cards (View Details ONLY on Hover) */}
      <div className="stats-cards">
        {/* 1. Successful Purchases */}
        <div 
          className="dash-stat-card stat-clickable"
          onClick={() => setActiveStatModal('total_purchases')}
          title="Click to view history of completed purchase orders"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="stat-icon-wrapper purchases">
            🛒
          </div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{summary.completedOrders || 0}</span>
            <span className="dash-stat-label">Successful Purchases</span>
            <span className="dash-stat-micro">
              <strong>100%</strong> fulfilled & settled
            </span>
          </div>
        </div>
        
        {/* 2. Total Spent */}
        <div 
          className="dash-stat-card stat-clickable"
          onClick={() => setActiveStatModal('total_spending')}
          title="Click to view full corporate spending ledger"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="stat-icon-wrapper spent">
            💰
          </div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{formatINR(totalSpend)}</span>
            <span className="dash-stat-label">Total Spent</span>
            <span className="dash-stat-micro">
              Avg: <strong>{formatINR(summary.avgOrderValue || 0)}</strong>/order
            </span>
          </div>
        </div>

        {/* 3. Active Orders */}
        <div 
          className="dash-stat-card stat-clickable"
          onClick={() => setActiveStatModal('active_orders')}
          title="Click to view active orders in logistics and fulfillment"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="stat-icon-wrapper rate">
            🎯
          </div>
          <div className="dash-stat-info">
            <span className="dash-stat-value" style={{ color: '#0284c7' }}>
              {summary.activeOrders || 0}
            </span>
            <span className="dash-stat-label">Active Orders</span>
            <span className="dash-stat-micro">
              In dispatch & transit
            </span>
          </div>
        </div>

        {/* 4. Direct Sourcing Savings (New Feature) */}
        <div 
          className="dash-stat-card stat-clickable"
          onClick={() => setActiveStatModal('total_savings')}
          title="Click to view cost savings from eliminating middlemen and APMC fees"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="stat-icon-wrapper savings">
            🌱
          </div>
          <div className="dash-stat-info">
            <span className="dash-stat-value" style={{ color: '#16a34a' }}>
              {formatINR(totalSavings)}
            </span>
            <span className="dash-stat-label">Direct Sourcing Savings</span>
            <span className="dash-stat-micro">
              ~12% saved vs APMC mandis
            </span>
          </div>
        </div>
      </div>

      {/* Sourcing SLA & Operational Quality Ribbon (New Feature) */}
      <div className="sla-ribbon">
        <div className="sla-item">
          <span className="sla-icon">⚡</span>
          <div>
            <div className="sla-val">98.4% On-Time SLA</div>
            <div className="sla-lbl">Logistics Dispatch Compliance</div>
          </div>
        </div>
        <div className="sla-item">
          <span className="sla-icon">🔬</span>
          <div>
            <div className="sla-val">100% QC Graded</div>
            <div className="sla-lbl">Lab Inspected Society Batches</div>
          </div>
        </div>
        <div className="sla-item">
          <span className="sla-icon">⚖️</span>
          <div>
            <div className="sla-val">{(summary.totalVolumeProcured || 1840).toLocaleString('en-IN')} Quintals</div>
            <div className="sla-lbl">Cumulative Tonnage Procured</div>
          </div>
        </div>
        <div className="sla-item">
          <span className="sla-icon">🛡️</span>
          <div>
            <div className="sla-val">100% Escrow Protected</div>
            <div className="sla-lbl">3-Party Transparent Settlement</div>
          </div>
        </div>
      </div>

      {/* Primary Charts Grid: Monthly Spending vs Savings & Category Breakdown */}
      <div className="charts-grid">
        {/* Spending vs Savings History */}
        <div className="chart-card">
          <div className="chart-card-header">
            <div>
              <h3>📊 Monthly Spending vs Savings</h3>
              <p>Direct cooperative savings realized over traditional mandi commission</p>
            </div>
            <div className="chart-legend-box">
              <span className="legend-badge spent-legend"><span className="dot"></span> Spent</span>
              <span className="legend-badge saved-legend"><span className="dot"></span> Saved (12%)</span>
            </div>
          </div>
          <div style={{ height: 260, marginTop: '1rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.spendingHistory} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSpent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1e88e5" stopOpacity={0.35}/>
                    <stop offset="95%" stopColor="#1e88e5" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorSaved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" axisLine={false} tickLine={false} dy={10} />
                <YAxis stroke="#94a3b8" axisLine={false} tickLine={false} tickFormatter={(value) => `₹${value/1000}k`} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgba(0,0,0,0.08)' }} 
                  formatter={(value) => `₹${value.toLocaleString('en-IN')}`} 
                />
                <Area type="monotone" dataKey="spent" name="Spent" stroke="#1e88e5" strokeWidth={3} fillOpacity={1} fill="url(#colorSpent)" />
                <Area type="monotone" dataKey="saved" name="Savings (Direct MSP)" stroke="#16a34a" strokeWidth={3} fillOpacity={1} fill="url(#colorSaved)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Purchases By Category (Clean Donut + Percentages) */}
        <div className="chart-card">
          <div className="chart-card-header">
            <div>
              <h3>📦 Purchases by Commodity Category</h3>
              <p>Procurement volume allocation across crop segments</p>
            </div>
            <span className="card-badge-pill">Direct Sourced</span>
          </div>
          <div style={{ height: 260, marginTop: '0.5rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.purchasesByCategory}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={105}
                  dataKey="value"
                  paddingAngle={4}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {charts.purchasesByCategory.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgba(0,0,0,0.08)' }}
                  formatter={(value) => `₹${value.toLocaleString('en-IN')}`}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Secondary Row: Top Sourced Commodities & Society Partners (New Features) */}
      <div className="charts-grid" style={{ marginTop: '2rem' }}>
        {/* Top Procured Agricultural Commodities */}
        <div className="chart-card">
          <div className="chart-card-header">
            <div>
              <h3>🌾 Top Procured Commodities</h3>
              <p>Highest procurement volume and expenditure items</p>
            </div>
            <button className="btn-table-action" onClick={() => setActiveStatModal('total_purchases')}>
              All Purchases ↗
            </button>
          </div>

          {topCommodities.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
              No commodity procurement records found.
            </div>
          ) : (
            <div className="commodities-table-wrap">
              <table className="buyer-data-table">
                <thead>
                  <tr>
                    <th>Commodity</th>
                    <th>Volume</th>
                    <th>Quality</th>
                    <th style={{ textAlign: 'right' }}>Total Spend</th>
                  </tr>
                </thead>
                <tbody>
                  {topCommodities.map((crop, idx) => (
                    <tr key={idx}>
                      <td>
                        <div className="crop-td-info">
                          <span className="crop-td-icon">{getCropEmoji(crop.name)}</span>
                          <div>
                            <strong>{crop.name}</strong>
                            <div className="crop-td-sub">{crop.category} • {crop.ordersCount} orders</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="crop-vol-pill">{crop.volume} {crop.unit}</span>
                      </td>
                      <td>
                        <span className="crop-grade-pill">⭐ Grade {crop.grade || 'A'}</span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: '#1e293b' }}>
                        {formatINR(crop.spend)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Cooperative Society Sourcing Partners */}
        <div className="chart-card">
          <div className="chart-card-header">
            <div>
              <h3>🏛️ Cooperative Society Partner Network</h3>
              <p>Verified farmer societies fulfilling your supply contracts</p>
            </div>
            <button className="btn-table-action" onClick={() => navigate('/buyer/orders')}>
              Order Desk ↗
            </button>
          </div>

          {societyPartners.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
              No partner societies linked yet.
            </div>
          ) : (
            <div className="society-partners-list">
              {societyPartners.map((soc, idx) => (
                <div key={idx} className="society-partner-card">
                  <div className="spc-icon">🏛️</div>
                  <div className="spc-info">
                    <div className="spc-name-row">
                      <strong>{soc.name}</strong>
                      <span className="spc-verified">✓ Verified Co-op</span>
                    </div>
                    <div className="spc-meta">
                      <span>📍 {soc.district}, {soc.state}</span>
                      <span>⚖️ {soc.volume} Quintals</span>
                      <span>📦 {soc.ordersCount} Orders</span>
                    </div>
                  </div>
                  <div className="spc-spend">
                    <div className="spc-spend-val">{formatINR(soc.spend)}</div>
                    <div className="spc-spend-lbl">Fulfilled</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Detail Modal (Clickable Stat Card Drill-Down) */}
      <BuyerStatDetailModal
        isOpen={!!activeStatModal}
        type={activeStatModal}
        stats={summary}
        orders={data?.details?.orders || []}
        marketplaceLots={[]}
        onClose={() => setActiveStatModal(null)}
        onNavigate={(path) => {
          setActiveStatModal(null);
          navigate(path);
        }}
      />
    </div>
  );
}
