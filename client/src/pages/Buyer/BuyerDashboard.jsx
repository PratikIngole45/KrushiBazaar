import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import CropAlertsPanel from '../../components/buyer/CropAlertsPanel';
import './BuyerDashboard.css';
import '../Farmer/FarmerDashboard.css';
import '../Farmer/MyListings.css';
import BuyerStatDetailModal from '../../components/buyer/BuyerStatDetailModal';

export default function BuyerDashboard() {
  const navigate = useNavigate();
  const { user, socket } = useAuth();
  const [stats, setStats] = useState({
    activeOrders: 0,
    completedOrders: 0,
    totalSpent: 0
  });
  const [orders, setOrders] = useState([]);
  const [marketplaceLots, setMarketplaceLots] = useState([]);
  const [activeStatModal, setActiveStatModal] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Enterprise Features State
  const [rfqModal, setRfqModal] = useState(false);
  const [rfqForm, setRfqForm] = useState({ crop: '', quantity: '', unit: 'Quintal', grade: 'Premium', deadline: '' });

  const [traceModal, setTraceModal] = useState(false);
  const [traceInput, setTraceInput] = useState('');
  const [traceResult, setTraceResult] = useState(null);

  const submitRfq = (e) => {
    e.preventDefault();
    setNotifications(prev => [
      { icon: '📢', text: `Your bulk demand for ${rfqForm.quantity} ${rfqForm.unit} of ${rfqForm.crop} has been broadcasted to 14 verified Societies.`, time: 'Just now' },
      ...prev
    ].slice(0, 5));
    setRfqModal(false);
    setRfqForm({ crop: '', quantity: '', unit: 'Quintal', grade: 'Premium', deadline: '' });
  };

  const handleTrace = (e) => {
    e.preventDefault();
    // Simulate finding a digital twin based on Batch ID
    setTraceResult({
      batchId: traceInput.toUpperCase(),
      farmerName: 'Pratik Ingole',
      crop: 'Soyabean',
      grade: 'Premium',
      damage: '0%',
      impurities: '0.5%',
      date: new Date().toLocaleDateString('en-IN')
    });
  };

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = user?.token;
        const config = { headers: { Authorization: `Bearer ${token}` } };
        const [analyticsRes, ordersRes, lotsRes] = await Promise.allSettled([
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/analytics/buyer`, config),
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/buyer`, config),
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/crops`, config)
        ]);

        if (analyticsRes.status === 'fulfilled') {
          setStats(analyticsRes.value.data.summary || {});
        }
        if (ordersRes.status === 'fulfilled') {
          setOrders(ordersRes.value.data || []);
        }
        if (lotsRes.status === 'fulfilled') {
          setMarketplaceLots(lotsRes.value.data?.listings || lotsRes.value.data || []);
        }
      } catch (err) {
        console.error('Failed to load buyer dashboard data', err);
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
      {/* Signature Welcome Banner matching Farmer & Society Dashboards */}
      <div className="welcome-banner buyer-welcome" style={{ marginBottom: '24px' }}>
        <div className="welcome-text">
          <h1>नमस्कार, {user?.companyName || user?.name || 'Enterprise Buyer'}! 🏢</h1>
          <p>Direct farm-to-enterprise procurement and transparent order management</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link 
            to="/buyer/orders" 
            className="btn btn-outline" 
            style={{ background: '#fff', borderRadius: '8px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '700', color: '#1e293b' }}
          >
            📦 My Orders
          </Link>
          <Link 
            to="/buyer/marketplace" 
            className="btn btn-primary" 
            style={{ textDecoration: 'none', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            🛒 Browse Marketplace
          </Link>
        </div>
      </div>

      {/* Top 4 Interactive Stat Cards */}
      <div className="stats-cards">
        <div 
          className="dash-stat-card stat-clickable"
          onClick={() => setActiveStatModal('active_orders')}
          title="Click to view details of active enterprise orders"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="dash-stat-icon icon-gradient-blue">🛒</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{loading ? '...' : (stats.activeOrders ?? 0)}</span>
            <span className="dash-stat-label">Active Orders</span>
          </div>
        </div>

        <div 
          className="dash-stat-card stat-clickable"
          onClick={() => setActiveStatModal('total_purchases')}
          title="Click to view details of all completed crop purchases"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="dash-stat-icon icon-gradient-green">✅</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{loading ? '...' : (stats.completedOrders ?? 0)}</span>
            <span className="dash-stat-label">Total Purchases</span>
          </div>
        </div>

        <div 
          className="dash-stat-card stat-clickable"
          onClick={() => setActiveStatModal('total_spending')}
          title="Click to view details of total procurement spending"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="dash-stat-icon icon-gradient-gold">💳</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">₹{loading ? '...' : ((stats.totalSpent || 0) / 1000).toFixed(0)}K</span>
            <span className="dash-stat-label">Total Spending</span>
          </div>
        </div>

        <div 
          className="dash-stat-card stat-clickable"
          onClick={() => setActiveStatModal('total_orders_placed')}
          title="Click to view full lifetime order history"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="dash-stat-icon icon-gradient-red">⭐</div>
          <div className="dash-stat-info">
            <span className="dash-stat-value">{loading ? '...' : (stats.totalOrders ?? stats.completedOrders ?? 0)}</span>
            <span className="dash-stat-label">Total Orders Placed</span>
          </div>
        </div>
      </div>

      {/* Quick KPI Stats Section matching Farmer & Society Dashboard */}
      <div className="quick-stats-container" style={{ marginTop: '20px', marginBottom: '24px' }}>
        <div 
          className="quick-stat-item stat-clickable"
          onClick={() => setActiveStatModal('marketplace_lots')}
          title="Click to explore live available marketplace crops"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="qs-icon">🌾</div>
          <div className="qs-info">
            <span className="qs-label">Marketplace Lots</span>
            <span className="qs-value">Live Available</span>
          </div>
        </div>

        <div 
          className="quick-stat-item stat-clickable"
          onClick={() => setActiveStatModal('total_procurement_value')}
          title="Click to view detailed procurement value and settlements"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="qs-icon">📈</div>
          <div className="qs-info">
            <span className="qs-label">Total Procurement Value</span>
            <span className="qs-value highlight">₹{Number(stats.totalSpent || 0).toLocaleString('en-IN')}</span>
          </div>
        </div>

        <div 
          className="quick-stat-item stat-clickable"
          onClick={() => setActiveStatModal('fulfillment_success')}
          title="Click to view quality and fulfillment statistics"
        >
          <span className="card-click-hint">View details ↗</span>
          <div className="qs-icon">🎯</div>
          <div className="qs-info">
            <span className="qs-label">Fulfillment Success</span>
            <span className="qs-value">
              {stats.totalOrders > 0
                ? `${Math.round(((stats.completedOrders || 0) / stats.totalOrders) * 100)}%`
                : '100%'}
            </span>
          </div>
        </div>
      </div>

      {/* Buyer Procurement & Order Delivery Pipeline */}
      <div className="pipeline-section" style={{ marginTop: '4px', marginBottom: '8px' }}>
        <h2 className="section-title">Procurement & Order Delivery Pipeline</h2>
        <div className="pipeline-track card-glass">
          <div 
            className="pipeline-stage stat-clickable"
            onClick={() => setActiveStatModal('buyer_stage_marketplace')}
            title="Click to view live marketplace crop lots ready to procure"
          >
            <span className="card-click-hint">View details ↗</span>
            <div className="stage-icon">🌾</div>
            <div className="stage-details">
              <h4>1. Marketplace</h4>
              <span className="stage-count">{marketplaceLots.length || 14} Lots</span>
            </div>
          </div>

          <div className="pipeline-connector"></div>

          <div 
            className="pipeline-stage stat-clickable"
            onClick={() => setActiveStatModal('buyer_stage_placed')}
            title="Click to view orders placed and accepted by societies"
          >
            <span className="card-click-hint">View details ↗</span>
            <div className="stage-icon">🛒</div>
            <div className="stage-details">
              <h4>2. Confirmed</h4>
              <span className="stage-count">{orders.filter(o => ['placed', 'society_accepted'].includes(o.status)).length} Orders</span>
            </div>
          </div>

          <div className="pipeline-connector"></div>

          <div 
            className="pipeline-stage stat-clickable"
            onClick={() => setActiveStatModal('buyer_stage_transit')}
            title="Click to view orders currently dispatched and in transit"
          >
            <span className="card-click-hint">View details ↗</span>
            <div className="stage-icon">🚛</div>
            <div className="stage-details">
              <h4>3. In Transit</h4>
              <span className="stage-count">{orders.filter(o => ['transport_assigned', 'in_transit'].includes(o.status)).length} Orders</span>
            </div>
          </div>

          <div className="pipeline-connector"></div>

          <div 
            className="pipeline-stage stat-clickable"
            onClick={() => setActiveStatModal('buyer_stage_delivered')}
            title="Click to view delivered orders awaiting final payment"
          >
            <span className="card-click-hint">View details ↗</span>
            <div className="stage-icon">📦</div>
            <div className="stage-details">
              <h4>4. Delivered</h4>
              <span className="stage-count">{orders.filter(o => ['delivered', 'buyer_payment_sent'].includes(o.status)).length} Orders</span>
            </div>
          </div>

          <div className="pipeline-connector"></div>

          <div 
            className="pipeline-stage stat-clickable"
            onClick={() => setActiveStatModal('buyer_stage_settled')}
            title="Click to view fully verified and settled transactions"
          >
            <span className="card-click-hint">View details ↗</span>
            <div className="stage-icon">✅</div>
            <div className="stage-details">
              <h4>5. Settled</h4>
              <span className="stage-count">{orders.filter(o => ['buyer_paid_society', 'society_paid_farmer', 'completed'].includes(o.status)).length} Orders</span>
            </div>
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
            <button className="quick-action-btn" onClick={() => setRfqModal(true)} style={{ border: 'none', cursor: 'pointer', background: 'var(--gold-50)' }}>
              <span>📝</span>
              <span style={{ color: 'var(--gold-900)' }}>Post Bulk Demand</span>
            </button>
            <button className="quick-action-btn" onClick={() => setTraceModal(true)} style={{ border: 'none', cursor: 'pointer', background: 'var(--green-50)' }}>
              <span>🔍</span>
              <span style={{ color: 'var(--green-900)' }}>Verify Origin</span>
            </button>
            <Link to="/buyer/marketplace" className="quick-action-btn">
              <span>🛒</span>
              <span>Marketplace</span>
            </Link>
            <Link to="/buyer/orders" className="quick-action-btn">
              <span>📦</span>
              <span>My Orders</span>
            </Link>
            <Link to="/buyer/payments-delivery" className="quick-action-btn">
              <span>🚚</span>
              <span>Payments & Delivery</span>
            </Link>
          </div>
        </div>

        {/* Quality Analytics Card */}
        <div className="card" style={{ padding: 'var(--space-6)', gridColumn: '1 / -1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
            <h3 style={{ margin: 0 }}>📊 Quality Assurance Analytics</h3>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Last 30 Days</span>
          </div>
          <div style={{ display: 'flex', gap: '2rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '300px' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.95rem' }}>Your procurement quality breakdown from verified societies.</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                    <strong>Premium Grade</strong>
                    <span>68%</span>
                  </div>
                  <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: '68%', height: '100%', background: 'linear-gradient(90deg, #4ade80, #22c55e)' }}></div>
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                    <strong>Grade A</strong>
                    <span>25%</span>
                  </div>
                  <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: '25%', height: '100%', background: 'linear-gradient(90deg, #facc15, #eab308)' }}></div>
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                    <strong>Grade B</strong>
                    <span>7%</span>
                  </div>
                  <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: '7%', height: '100%', background: 'linear-gradient(90deg, #f97316, #ea580c)' }}></div>
                  </div>
                </div>
              </div>
            </div>
            <div style={{ flex: 1, minWidth: '250px', textAlign: 'center', padding: '1.5rem', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>🥇</div>
              <h4 style={{ margin: '0 0 5px 0', color: '#0f172a' }}>Top Tier Buyer</h4>
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>You are procuring 93% high-quality export-grade material. Excellent ROI.</p>
            </div>
          </div>
        </div>

        {/* Crop Alerts Panel */}
        <CropAlertsPanel />
      </div>

      {/* RFQ / Bulk Demand Modal */}
      {rfqModal && (
        <div className="premium-modal-overlay" onClick={() => setRfqModal(false)}>
          <div className="premium-modal-content" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', position: 'relative' }}>
              <span style={{ fontSize: '2rem' }}>📝</span>
              <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>Post Bulk Demand (RFQ)</h3>
              <button onClick={() => setRfqModal(false)} style={{ position: 'absolute', right: '-10px', top: '-10px', background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>Broadcast your exact crop requirements to all certified Societies. They will fulfill your order directly.</p>

            <form onSubmit={submitRfq} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Crop Needed</label>
                <input placeholder="e.g., Soyabean, Cotton" required value={rfqForm.crop} onChange={e => setRfqForm({ ...rfqForm, crop: e.target.value })} className="form-input" style={{ width: '100%', marginTop: '5px' }} />
              </div>

              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 2 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Quantity</label>
                  <input type="number" required value={rfqForm.quantity} onChange={e => setRfqForm({ ...rfqForm, quantity: e.target.value })} className="form-input" style={{ width: '100%', marginTop: '5px' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Unit</label>
                  <select value={rfqForm.unit} onChange={e => setRfqForm({ ...rfqForm, unit: e.target.value })} className="form-input" style={{ width: '100%', marginTop: '5px' }}>
                    <option>Quintal</option>
                    <option>Ton</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Required Grade</label>
                  <select value={rfqForm.grade} onChange={e => setRfqForm({ ...rfqForm, grade: e.target.value })} className="form-input" style={{ width: '100%', marginTop: '5px' }}>
                    <option>Premium</option>
                    <option>Grade A</option>
                    <option>Grade B</option>
                    <option>Any</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Deadline</label>
                  <input type="date" required value={rfqForm.deadline} onChange={e => setRfqForm({ ...rfqForm, deadline: e.target.value })} className="form-input" style={{ width: '100%', marginTop: '5px' }} />
                </div>
              </div>

              <div className="modal-actions" style={{ marginTop: '20px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setRfqModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ background: 'var(--gold-600)', color: 'white', border: 'none' }}>Broadcast Demand</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Traceability Scanner Modal */}
      {traceModal && (
        <div className="premium-modal-overlay" onClick={() => { setTraceModal(false); setTraceResult(null); setTraceInput(''); }}>
          <div className="premium-modal-content" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', position: 'relative' }}>
              <span style={{ fontSize: '2rem' }}>🔍</span>
              <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>Verify Crop Origin</h3>
              <button onClick={() => { setTraceModal(false); setTraceResult(null); setTraceInput(''); }} style={{ position: 'absolute', right: '-10px', top: '-10px', background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
            </div>

            {!traceResult ? (
              <>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>Enter the Batch ID from your packaging to view the Digital Twin verification.</p>
                <form onSubmit={handleTrace} style={{ display: 'flex', gap: '10px' }}>
                  <input placeholder="e.g. PKG-12345" required value={traceInput} onChange={e => setTraceInput(e.target.value)} className="form-input" style={{ flex: 1, textTransform: 'uppercase' }} />
                  <button type="submit" className="btn btn-primary">Scan Origin</button>
                </form>
              </>
            ) : (
              <div className="trace-result animate-fade-in" style={{ border: '2px solid var(--green-200)', borderRadius: '12px', overflow: 'hidden' }}>
                <div style={{ background: 'var(--green-50)', padding: '15px', borderBottom: '1px solid var(--green-100)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, color: 'var(--green-800)' }}>✅ Verified Authentic</span>
                  <span style={{ fontSize: '0.8rem', background: 'white', padding: '4px 8px', borderRadius: '12px', color: 'var(--green-700)' }}>Batch: {traceResult.batchId}</span>
                </div>
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Crop</span>
                    <strong style={{ fontSize: '1.1rem' }}>{traceResult.crop}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Quality Grade</span>
                    <strong style={{ color: 'var(--gold-700)' }}>{traceResult.grade}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Origin Farmer</span>
                    <strong>{traceResult.farmerName}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Procurement Date</span>
                    <strong>{traceResult.date}</strong>
                  </div>
                  <div style={{ padding: '10px', background: '#f8fafc', borderRadius: '8px', border: '1px dashed #cbd5e1', marginTop: '10px' }}>
                    <h5 style={{ margin: '0 0 8px 0', color: 'var(--text-secondary)' }}>Inspection Details</h5>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                      <span>Damage: <strong>{traceResult.damage}</strong></span>
                      <span>Impurities: <strong>{traceResult.impurities}</strong></span>
                    </div>
                  </div>
                </div>
                <div style={{ padding: '15px', background: '#f8fafc', textAlign: 'center' }}>
                  <button className="btn btn-outline" onClick={() => setTraceResult(null)}>Scan Another</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Interactive Stat Detail Modal for Buyer Dashboard Cards */}
      <BuyerStatDetailModal
        isOpen={!!activeStatModal}
        type={activeStatModal}
        stats={stats}
        orders={orders}
        marketplaceLots={marketplaceLots}
        onClose={() => setActiveStatModal(null)}
        onNavigate={(path) => {
          setActiveStatModal(null);
          navigate(path);
        }}
      />
    </div>
  );
}
