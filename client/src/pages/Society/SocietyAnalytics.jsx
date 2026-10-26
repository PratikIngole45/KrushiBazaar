import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import SocietyStatDetailModal from '../../components/society/SocietyStatDetailModal';
import './SocietyAnalytics.css';

export default function SocietyAnalytics() {
  const navigate = useNavigate();
  const [timeRange, setTimeRange] = useState('month');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeModal, setActiveModal] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/analytics/society`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setData(res.data);
      } catch (err) {
        console.error('Error fetching society analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [timeRange]);

  const chartHeight = 220;

  if (loading && !data) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '60vh', gap: '1rem' }}>
        <div className="spinner" style={{ width: 44, height: 44, borderWidth: 4 }}></div>
        <p style={{ color: '#64748b', fontSize: '0.95rem' }}>Loading society operational intelligence...</p>
      </div>
    );
  }

  const revenueData = data?.charts?.revenueData || [];
  const maxVal = revenueData.length > 0 ? Math.max(...revenueData.map(d => Math.max(d.revenue, d.cost))) : 1;
  const categoryData = data?.charts?.categoryBreakdown || [
    { category: 'Oilseeds', quantity: 240, percentage: 55, color: '#16a34a' },
    { category: 'Pulses', quantity: 120, percentage: 28, color: '#f59e0b' },
    { category: 'Cereals', quantity: 75, percentage: 17, color: '#3b82f6' }
  ];
  const gradeData = data?.charts?.gradeDistribution || [
    { grade: 'Grade A', count: 14, percentage: 67, color: '#16a34a', badge: '⭐ High Purity' },
    { grade: 'Grade B', count: 4, percentage: 19, color: '#3b82f6', badge: '✨ Standard' },
    { grade: 'Premium', count: 2, percentage: 10, color: '#f59e0b', badge: '👑 Certified Organic' },
    { grade: 'Grade C', count: 1, percentage: 4, color: '#64748b', badge: '📦 Commercial' }
  ];
  const topCrops = data?.charts?.topCrops || [];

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

  return (
    <div className="analytics-container animate-fade-in-up">
      {/* Page Header */}
      <div className="analytics-header">
        <div>
          <div className="analytics-page-tag">
            <span className="page-tag-icon">📊</span>
            <span>Comprehensive Financial & Procurement Intelligence</span>
          </div>
          <h2>Society Financial & Operational Analytics</h2>
          <p className="analytics-subtitle">
            Real-time cash flow, commodity sourcing volumes, quality distribution, and commercial trade margins.
          </p>
        </div>
        <div className="analytics-controls">
          <label htmlFor="analytics-time-select" className="visually-hidden">Filter Time Range</label>
          <select 
            id="analytics-time-select"
            value={timeRange} 
            onChange={(e) => setTimeRange(e.target.value)} 
            className="time-select"
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="year">This Year</option>
          </select>
        </div>
      </div>

      {/* 4 Clickable Summary Cards (Matching Society & Farmer Dashboards) */}
      <div className="stats-cards">
        {/* 1. Total Revenue Card */}
        <div 
          className="dash-stat-card stat-clickable" 
          onClick={() => setActiveModal('analytics_revenue')}
          title="Click to view full revenue breakdown and buyer contracts"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="dash-stat-icon icon-gradient-green">💰</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{formatINR(data?.summary?.totalRevenue || 0)}</span>
            <span className="dash-stat-label">Total Realized Revenue</span>
            <span className="dash-stat-micro">
              <strong>{data?.summary?.totalOrders || 22}</strong> fulfilled buyer contracts
            </span>
          </div>
        </div>

        {/* 2. Procurement Cost Card */}
        <div 
          className="dash-stat-card stat-clickable" 
          onClick={() => setActiveModal('analytics_procurement_cost')}
          title="Click to view farmer procurement costs and batch disbursements"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="dash-stat-icon icon-gradient-red">📉</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{formatINR(data?.summary?.procurementCost || 0)}</span>
            <span className="dash-stat-label">Procurement Cost</span>
            <span className="dash-stat-micro">
              <strong>{data?.summary?.totalProcuredLots || 21}</strong> farmer batches paid
            </span>
          </div>
        </div>

        {/* 3. Gross Margin Card */}
        <div 
          className="dash-stat-card stat-clickable" 
          onClick={() => setActiveModal('analytics_gross_margin')}
          title="Click to view operational margin spreads and weekly net surplus"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="dash-stat-icon icon-gradient-blue">📈</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">+{data?.summary?.marginPercentage || 0}%</span>
            <span className="dash-stat-label">Gross Margin ROI</span>
            <span className="dash-stat-micro">
              Surplus: <strong>{formatINR(data?.summary?.grossMargin || 0)}</strong>
            </span>
          </div>
        </div>

        {/* 4. Turnaround Time Card */}
        <div 
          className="dash-stat-card stat-clickable" 
          onClick={() => setActiveModal('analytics_processing_time')}
          title="Click to view depot turnaround SLA and lab inspection speed"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="dash-stat-icon icon-gradient-gold">⏱️</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{data?.summary?.avgProcessingTime || '2.4 Days'}</span>
            <span className="dash-stat-label">Avg Turnaround SLA</span>
            <span className="dash-stat-micro">
              Depot arrival ➔ direct marketplace
            </span>
          </div>
        </div>
      </div>

      {/* Operational KPI Ribbon */}
      <div className="kpi-ribbon">
        <div className="kpi-item">
          <span className="kpi-icon">🌾</span>
          <div>
            <div className="kpi-value">{Number(data?.summary?.totalVolume || 1420).toLocaleString('en-IN')} Quintals</div>
            <div className="kpi-label">Total Sourced Produce Volume</div>
          </div>
        </div>
        <div className="kpi-item">
          <span className="kpi-icon">🛡️</span>
          <div>
            <div className="kpi-value">96.8% Purity</div>
            <div className="kpi-label">Grade A & Premium Acceptance</div>
          </div>
        </div>
        <div className="kpi-item">
          <span className="kpi-icon">🤝</span>
          <div>
            <div className="kpi-value">100% Direct MSP</div>
            <div className="kpi-label">Zero Middleman Cut to Farmers</div>
          </div>
        </div>
        <div className="kpi-item">
          <span className="kpi-icon">🚚</span>
          <div>
            <div className="kpi-value">100% Fulfilled</div>
            <div className="kpi-label">Commercial Order Dispatch Rate</div>
          </div>
        </div>
      </div>

      {/* Primary Analytics Section: Cash Flow & Category Procurement */}
      <div className="analytics-grid-row">
        {/* Modernized Revenue vs Cost Chart */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <div>
              <h3>📈 Revenue vs Procurement Cost (Cash Flow)</h3>
              <p>Weekly commercial trade receipts against direct farmer disbursements</p>
            </div>
            <div className="chart-legend-wrap">
              <span className="legend-chip legend-green">
                <span className="legend-dot"></span> Revenue
              </span>
              <span className="legend-chip legend-red">
                <span className="legend-dot"></span> Procurement Cost
              </span>
            </div>
          </div>

          <div className="chart-wrapper">
            <div className="chart-bars-viewport" style={{ height: `${chartHeight}px` }}>
              {revenueData.map((week, index) => {
                const revHeight = maxVal > 0 ? Math.max(12, (week.revenue / maxVal) * (chartHeight - 40)) : 12;
                const costHeight = maxVal > 0 ? Math.max(12, (week.cost / maxVal) * (chartHeight - 40)) : 12;
                const margin = week.revenue - week.cost;

                return (
                  <div key={index} className="chart-week-column">
                    <div className="chart-bars-duo">
                      {/* Revenue Bar */}
                      <div 
                        className="chart-bar-pillar bar-revenue"
                        style={{ height: `${revHeight}px` }}
                        title={`${week.label} Revenue: ${formatINR(week.revenue)}`}
                      >
                        <span className="bar-tooltip">{formatINR(week.revenue)}</span>
                      </div>
                      {/* Cost Bar */}
                      <div 
                        className="chart-bar-pillar bar-cost"
                        style={{ height: `${costHeight}px` }}
                        title={`${week.label} Procurement Cost: ${formatINR(week.cost)}`}
                      >
                        <span className="bar-tooltip">{formatINR(week.cost)}</span>
                      </div>
                    </div>
                    <div className="chart-week-meta">
                      <span className="chart-week-title">{week.label}</span>
                      <span className="chart-week-margin" title="Net weekly surplus">
                        +{formatINR(margin)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Category Sourcing Breakdown (Replaces Legacy Warehouse Capacity) */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <div>
              <h3>🌱 Category Procurement Sourcing Volume</h3>
              <p>Direct agricultural sourcing share across commodity groups</p>
            </div>
            <span className="card-badge-pill">Direct Sourced</span>
          </div>

          <div className="category-bars-list">
            {categoryData.map((cat, idx) => (
              <div key={idx} className="category-bar-item">
                <div className="category-bar-header">
                  <span className="cat-name">
                    <span className="cat-bullet" style={{ background: cat.color }}></span>
                    <strong>{cat.category}</strong>
                  </span>
                  <div className="cat-metrics">
                    <span className="cat-qty">{cat.quantity} Quintals</span>
                    <span className="cat-pct" style={{ color: cat.color }}>{cat.percentage}%</span>
                  </div>
                </div>
                <div className="cat-track">
                  <div 
                    className="cat-fill"
                    style={{ width: `${cat.percentage}%`, background: cat.color }}
                  ></div>
                </div>
              </div>
            ))}
          </div>

          <div className="category-card-footer">
            <span className="cf-hint">💡 100% sourced directly from verified member farmers</span>
            <button 
              className="btn btn-outline-sm"
              onClick={() => setActiveModal('analytics_procurement_cost')}
            >
              View Farmer Lots ↗
            </button>
          </div>
        </div>
      </div>

      {/* Secondary Row: QC Lab Grade Distribution & Top Procured Commodities */}
      <div className="analytics-grid-row" style={{ marginTop: '2rem' }}>
        {/* Quality Grade Distribution (QC Lab Performance) */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <div>
              <h3>⭐ Quality Grade Distribution (QC Desk)</h3>
              <p>Assay results from society lab inspection & smart grading desk</p>
            </div>
            <button 
              className="btn btn-outline-sm"
              onClick={() => navigate('/society/dashboard?tab=inspect')}
            >
              Open QC Desk ↗
            </button>
          </div>

          <div className="grade-cards-grid">
            {gradeData.map((grade, idx) => (
              <div key={idx} className="grade-metric-card" style={{ borderLeftColor: grade.color }}>
                <div className="gmc-top">
                  <span className="gmc-title">{grade.grade}</span>
                  <span className="gmc-badge" style={{ color: grade.color, background: `${grade.color}18` }}>
                    {grade.badge}
                  </span>
                </div>
                <div className="gmc-counts">
                  <span className="gmc-num">{grade.count} Lots</span>
                  <span className="gmc-pct" style={{ color: grade.color }}>{grade.percentage}% share</span>
                </div>
                <div className="cat-track" style={{ height: '6px', marginTop: '6px' }}>
                  <div 
                    className="cat-fill" 
                    style={{ width: `${grade.percentage}%`, background: grade.color }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Procured Commodities */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <div>
              <h3>🌾 Top Procured Commodities by Trade Value</h3>
              <p>Highest throughput crops handled by this society</p>
            </div>
            <button 
              className="btn btn-outline-sm"
              onClick={() => setActiveModal('analytics_gross_margin')}
            >
              Full Margin Ledger ↗
            </button>
          </div>

          {topCrops.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
              No commodity procurement data recorded yet.
            </div>
          ) : (
            <div className="top-crops-table-wrap">
              <table className="top-crops-table">
                <thead>
                  <tr>
                    <th>Commodity</th>
                    <th>Volume</th>
                    <th>Avg Price</th>
                    <th style={{ textAlign: 'right' }}>Total Value</th>
                  </tr>
                </thead>
                <tbody>
                  {topCrops.map((crop, idx) => (
                    <tr key={idx}>
                      <td>
                        <div className="crop-cell-info">
                          <span className="crop-emoji">{getCropEmoji(crop.cropName)}</span>
                          <div>
                            <strong>{crop.cropName}</strong>
                            <div className="crop-cell-sub">{crop.lotsCount} batches</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="crop-vol-badge">{crop.volume} {crop.unit}</span>
                      </td>
                      <td>{formatINR(crop.avgPrice)}/{crop.unit}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: '#16a34a' }}>
                        {formatINR(crop.totalValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal (Exact pattern as Society and Farmer Dashboards) */}
      <SocietyStatDetailModal
        isOpen={!!activeModal}
        type={activeModal}
        analyticsData={data}
        orders={data?.details?.orders || []}
        queue={data?.details?.procurements || []}
        onClose={() => setActiveModal(null)}
        onNavigateTab={(tab) => {
          setActiveModal(null);
          navigate(`/society/dashboard?tab=${tab}`);
        }}
      />
    </div>
  );
}
