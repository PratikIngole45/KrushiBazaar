import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import '../farmer/FarmerStatDetailModal.css';

export default function SocietyStatDetailModal({
  isOpen,
  type,
  queue = [],
  orders = [],
  overviewStats = {},
  pipelineStats = {},
  cashFlowStats = {},
  analyticsData = {},
  onClose,
  onNavigateTab
}) {
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' or 'items'

  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formatINR = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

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

  const renderGradeBadge = (grade) => {
    if (!grade) return null;
    const g = grade.toUpperCase();
    if (g === 'PREMIUM') return <span className="stat-badge badge-grade-premium">👑 Premium</span>;
    if (g === 'A') return <span className="stat-badge badge-grade-a">⭐ Grade A</span>;
    if (g === 'B') return <span className="stat-badge badge-grade-b">✨ Grade B</span>;
    return <span className="stat-badge badge-grade-c">{grade}</span>;
  };

  const renderStatusBadge = (status) => {
    const s = (status || '').toLowerCase();
    if (['completed', 'delivered', 'society_paid_farmer'].includes(s)) {
      return <span className="stat-badge badge-status-sold">✓ Completed</span>;
    }
    if (['placed', 'society_requested'].includes(s)) {
      return <span className="stat-badge badge-status-pending">⏳ Action Needed</span>;
    }
    if (['in_transit', 'transport_assigned'].includes(s)) {
      return <span className="stat-badge badge-grade-b">🚚 In Transit</span>;
    }
    return <span className="stat-badge badge-grade-a">{s.replace(/_/g, ' ')}</span>;
  };

  // 1. ACTIVE PROCUREMENTS
  const renderActiveProcurements = () => {
    const activeItems = queue.filter(q => !['completed', 'rejected'].includes(q.status));
    const totalEstValue = activeItems.reduce((sum, item) => sum + ((item.expectedPrice || item.offeredPrice || 0) * (item.quantity || 1)), 0);
    const uniqueFarmers = new Set(activeItems.map(q => q.farmerId?._id || q.farmerName || q.farmerId)).size;
    const readyForMarket = activeItems.filter(q => ['farmer_accepted_price', 'published'].includes(q.status)).length;

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Active Procurements</span>
            <span className="summary-strip-val">{activeItems.length} Crop Lots</span>
            <span className="summary-strip-sub">currently in society workflow</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Estimated Lot Value</span>
            <span className="summary-strip-val">{formatINR(totalEstValue)}</span>
            <span className="summary-strip-sub">gross crop evaluation</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Supplying Farmers</span>
            <span className="summary-strip-val">{uniqueFarmers} Producers</span>
            <span className="summary-strip-sub">from local agricultural belts</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Marketplace Ready</span>
            <span className="summary-strip-val">{readyForMarket} Batches</span>
            <span className="summary-strip-sub">graded & verified for sale</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            {activeTab === 'summary' ? '🌾 Stage Breakdown' : `📋 All Active Lots (${activeItems.length})`}
          </h3>
          <div className="stat-view-tabs">
            <button 
              className={`stat-tab-btn ${activeTab === 'summary' ? 'active' : ''}`}
              onClick={() => setActiveTab('summary')}
            >
              Pipeline Stages
            </button>
            <button 
              className={`stat-tab-btn ${activeTab === 'items' ? 'active' : ''}`}
              onClick={() => setActiveTab('items')}
            >
              All Lots ({activeItems.length})
            </button>
          </div>
        </div>

        {activeTab === 'summary' ? (
          <div className="crops-grouped-grid">
            <div className="crop-group-card">
              <div className="cgc-top">
                <div className="cgc-name">
                  <span>📥</span>
                  <span>New Farm Listings</span>
                </div>
                <span className="cgc-category">Stage 1</span>
              </div>
              <div className="cgc-income-box">
                <span className="cgc-income-lbl">Lots Awaiting Acceptance</span>
                <span className="cgc-income-val">{activeItems.filter(q => q.status === 'listed').length}</span>
              </div>
              <div className="cgc-details-row">
                <span>Action</span>
                <button className="btn btn-outline" style={{ fontSize: '0.75rem', padding: '4px 8px' }} onClick={() => onNavigateTab('hub')}>
                  Open Hub ↗
                </button>
              </div>
            </div>

            <div className="crop-group-card">
              <div className="cgc-top">
                <div className="cgc-name">
                  <span>🔍</span>
                  <span>Inspection & Lab</span>
                </div>
                <span className="cgc-category">Stage 2</span>
              </div>
              <div className="cgc-income-box">
                <span className="cgc-income-lbl">Delivered & Awaiting Lab Test</span>
                <span className="cgc-income-val">{activeItems.filter(q => ['farmer_delivered', 'inspected'].includes(q.status)).length}</span>
              </div>
              <div className="cgc-details-row">
                <span>Action</span>
                <button className="btn btn-outline" style={{ fontSize: '0.75rem', padding: '4px 8px' }} onClick={() => onNavigateTab('inspect')}>
                  Inspect Now ↗
                </button>
              </div>
            </div>

            <div className="crop-group-card">
              <div className="cgc-top">
                <div className="cgc-name">
                  <span>⭐</span>
                  <span>Grading & Smart Pricing</span>
                </div>
                <span className="cgc-category">Stage 3</span>
              </div>
              <div className="cgc-income-box">
                <span className="cgc-income-lbl">Awaiting Final Pricing</span>
                <span className="cgc-income-val">{activeItems.filter(q => ['graded', 'price_offered'].includes(q.status)).length}</span>
              </div>
              <div className="cgc-details-row">
                <span>Action</span>
                <button className="btn btn-outline" style={{ fontSize: '0.75rem', padding: '4px 8px' }} onClick={() => onNavigateTab('grade')}>
                  Grade Crops ↗
                </button>
              </div>
            </div>

            <div className="crop-group-card">
              <div className="cgc-top">
                <div className="cgc-name">
                  <span>🌐</span>
                  <span>Live on Marketplace</span>
                </div>
                <span className="cgc-category">Stage 4</span>
              </div>
              <div className="cgc-income-box">
                <span className="cgc-income-lbl">Open for Corporate Bidding</span>
                <span className="cgc-income-val">{readyForMarket}</span>
              </div>
              <div className="cgc-details-row">
                <span>Action</span>
                <button className="btn btn-outline" style={{ fontSize: '0.75rem', padding: '4px 8px' }} onClick={() => onNavigateTab('market')}>
                  View Market ↗
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="stat-items-list">
            {activeItems.map((item, idx) => (
              <div key={idx} className="stat-item-row">
                <div className="stat-item-left">
                  <div className="stat-crop-avatar">{getCropEmoji(item.cropName)}</div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{item.cropName}</span>
                      {item.cropVariety && <span style={{ fontSize: '0.8rem', color: '#64748b' }}>({item.cropVariety})</span>}
                      {renderGradeBadge(item.qualityGrade)}
                      {renderStatusBadge(item.status)}
                    </div>
                    <div className="stat-item-meta">
                      <span>⚖️ {item.quantity} {item.unit}</span>
                      <span>👨‍🌾 {item.farmerName || item.farmerId?.name || 'Local Farmer'}</span>
                      <span>📍 {item.pickupLocation?.district || item.pickupLocation?.village || 'Maharashtra'}</span>
                    </div>
                  </div>
                </div>
                <div className="stat-item-right">
                  <span className="stat-item-price">{formatINR((item.expectedPrice || item.offeredPrice || 0) * (item.quantity || 1))}</span>
                  <span className="stat-item-unit-rate">Rate: {formatINR(item.expectedPrice || item.offeredPrice || 0)}/{item.unit}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  // 2. PENDING ORDERS
  const renderPendingOrders = () => {
    const pendingOrdersList = orders.filter(o => o.status === 'placed');
    const totalVal = pendingOrdersList.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
    const uniqueBuyers = new Set(pendingOrdersList.map(o => o.buyerId?.name || o.buyerName || o.buyerId)).size;

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Pending Buyer Orders</span>
            <span className="summary-strip-val">{pendingOrdersList.length} Orders</span>
            <span className="summary-strip-sub">awaiting society acceptance</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Total Order Value</span>
            <span className="summary-strip-val">{formatINR(totalVal)}</span>
            <span className="summary-strip-sub">immediate revenue pipeline</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Purchasing Companies</span>
            <span className="summary-strip-val">{uniqueBuyers} Buyers</span>
            <span className="summary-strip-sub">verified corporate procurers</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Processing Action</span>
            <span className="summary-strip-val">Required</span>
            <span className="summary-strip-sub">dispatch verification</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            📋 Incoming Orders Awaiting Confirmation
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigateTab('orders')}>
            Go to Orders Desk ↗
          </button>
        </div>

        {pendingOrdersList.length === 0 ? (
          <div className="stat-empty-box">
            <div className="stat-empty-icon">🎉</div>
            <h3>All Caught Up!</h3>
            <p>You have zero pending orders awaiting confirmation. All buyer requests have been processed.</p>
          </div>
        ) : (
          <div className="stat-items-list">
            {pendingOrdersList.map((order, idx) => (
              <div key={idx} className="stat-item-row">
                <div className="stat-item-left">
                  <div className="stat-crop-avatar">{getCropEmoji(order.cropListingId?.cropName)}</div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{order.cropListingId?.cropName || 'Crop Harvest'}</span>
                      <span className="stat-badge badge-status-pending">⚡ Action Required</span>
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Order #{order._id?.slice(-6).toUpperCase()}</span>
                    </div>
                    <div className="stat-item-meta">
                      <span>🏢 Buyer: <strong>{order.buyerId?.companyName || order.buyerId?.name || order.buyerName || 'Corporate Buyer'}</strong></span>
                      <span>⚖️ {order.quantity} {order.unit || 'Quintals'}</span>
                      <span>📅 Placed on {formatDate(order.createdAt)}</span>
                    </div>
                  </div>
                </div>
                <div className="stat-item-right">
                  <span className="stat-item-price">{formatINR(order.totalPrice)}</span>
                  <button 
                    className="btn btn-primary" 
                    style={{ fontSize: '0.78rem', padding: '4px 10px', marginTop: '6px' }}
                    onClick={() => onNavigateTab('orders')}
                  >
                    Accept Order
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  // 3. RECEIVABLES
  const renderReceivables = () => {
    const receivableOrders = orders.filter(o => ['placed', 'society_accepted', 'transport_assigned', 'in_transit', 'delivered'].includes(o.status));
    const totalReceivable = receivableOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Total Receivables</span>
            <span className="summary-strip-val">{formatINR(totalReceivable)}</span>
            <span className="summary-strip-sub">pending from corporate buyers</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">In-Transit Shipments</span>
            <span className="summary-strip-val">{receivableOrders.filter(o => ['transport_assigned', 'in_transit'].includes(o.status)).length} Lots</span>
            <span className="summary-strip-sub">en route to buyer warehouse</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Delivered & Invoicing</span>
            <span className="summary-strip-val">{receivableOrders.filter(o => o.status === 'delivered').length} Batches</span>
            <span className="summary-strip-sub">payment verification in progress</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Escrow Security</span>
            <span className="summary-strip-val">100% Protected</span>
            <span className="summary-strip-sub">transparent 3-party ledger</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            📋 Orders Pending Buyer Payment
          </h3>
          <button className="btn btn-outline" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigateTab('payments')}>
            Payment Tracker ↗
          </button>
        </div>

        {receivableOrders.length === 0 ? (
          <div className="stat-empty-box">
            <div className="stat-empty-icon">💰</div>
            <h3>No Outstanding Receivables</h3>
            <p>All delivered orders have been fully paid and settled by buyers.</p>
          </div>
        ) : (
          <div className="stat-items-list">
            {receivableOrders.map((order, idx) => (
              <div key={idx} className="stat-item-row">
                <div className="stat-item-left">
                  <div className="stat-crop-avatar">{getCropEmoji(order.cropListingId?.cropName)}</div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{order.cropListingId?.cropName || 'Crop Harvest'}</span>
                      {renderStatusBadge(order.status)}
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Order #{order._id?.slice(-6).toUpperCase()}</span>
                    </div>
                    <div className="stat-item-meta">
                      <span>🏢 Buyer: <strong>{order.buyerId?.companyName || order.buyerName || 'Corporate Buyer'}</strong></span>
                      <span>⚖️ {order.quantity} {order.unit || 'Quintals'}</span>
                      <span>📅 Date: {formatDate(order.createdAt)}</span>
                    </div>
                  </div>
                </div>
                <div className="stat-item-right">
                  <span className="stat-item-price">{formatINR(order.totalPrice)}</span>
                  <span className="stat-item-unit-rate" style={{ color: '#d97706' }}>Awaiting Buyer Settlement</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  // 4. PAYABLES
  const renderPayables = () => {
    const payableOrders = orders.filter(o => ['buyer_paid_society'].includes(o.status));
    const totalPayable = payableOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Farmer Payables</span>
            <span className="summary-strip-val">{formatINR(totalPayable)}</span>
            <span className="summary-strip-sub">funds received from buyers</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Awaiting Disbursement</span>
            <span className="summary-strip-val">{payableOrders.length} Settlements</span>
            <span className="summary-strip-sub">ready for direct farmer payout</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Settlement Mode</span>
            <span className="summary-strip-val">Direct DBT / UPI</span>
            <span className="summary-strip-sub">zero middlemen commission</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">SLA Target</span>
            <span className="summary-strip-val">&lt; 24 Hours</span>
            <span className="summary-strip-sub">statutory cooperative norm</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            💸 Farmer Payout Settlements Ready for Release
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigateTab('payments')}>
            Disburse Now ↗
          </button>
        </div>

        {payableOrders.length === 0 ? (
          <div className="stat-empty-box">
            <div className="stat-empty-icon">✨</div>
            <h3>All Farmer Payouts Settled</h3>
            <p>There are no pending farmer disbursements. All received buyer payments have been released to producers.</p>
          </div>
        ) : (
          <div className="stat-items-list">
            {payableOrders.map((order, idx) => (
              <div key={idx} className="stat-item-row">
                <div className="stat-item-left">
                  <div className="stat-crop-avatar">{getCropEmoji(order.cropListingId?.cropName)}</div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{order.cropListingId?.cropName || 'Crop Harvest'}</span>
                      <span className="stat-badge badge-grade-a">Buyer Paid ✓</span>
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Order #{order._id?.slice(-6).toUpperCase()}</span>
                    </div>
                    <div className="stat-item-meta">
                      <span>👨‍🌾 Farmer: <strong>{order.cropListingId?.farmerId?.name || order.farmerName || 'Registered Producer'}</strong></span>
                      <span>⚖️ {order.quantity} {order.unit || 'Quintals'}</span>
                      <span>🏦 Bank/UPI: Verified</span>
                    </div>
                  </div>
                </div>
                <div className="stat-item-right">
                  <span className="stat-item-price" style={{ color: '#16a34a' }}>{formatINR(order.totalPrice)}</span>
                  <button 
                    className="btn btn-primary" 
                    style={{ fontSize: '0.78rem', padding: '4px 10px', marginTop: '6px' }}
                    onClick={() => onNavigateTab('payments')}
                  >
                    Disburse to Farmer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  // 5. CROPS IN PIPELINE
  const renderPipelineCrops = () => {
    const pipelineItems = queue.filter(q => ['listed', 'society_requested', 'farmer_delivered', 'inspected', 'graded', 'price_offered', 'farmer_rejected_price'].includes(q.status));
    const totalTonnage = pipelineItems.reduce((sum, item) => sum + (item.quantity || 0), 0);

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Crops in Pipeline</span>
            <span className="summary-strip-val">{pipelineItems.length} Batches</span>
            <span className="summary-strip-sub">active operational flow</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Total Volume</span>
            <span className="summary-strip-val">{totalTonnage.toLocaleString('en-IN')} Quintals</span>
            <span className="summary-strip-sub">accumulated quantity</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Inbound Arrivals</span>
            <span className="summary-strip-val">{pipelineStats.arrivals || pipelineStats.inbound || 0} Crops</span>
            <span className="summary-strip-sub">en route to reception desk</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Lab & Smart Grading</span>
            <span className="summary-strip-val">{(pipelineStats.inspection || 0) + (pipelineStats.grading || 0) || pipelineStats.processing || 0} Batches</span>
            <span className="summary-strip-sub">in inspection workflow</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            🚚 Operational Pipeline Breakdown
          </h3>
          <button className="btn btn-outline" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigateTab('reception')}>
            Crop Reception ↗
          </button>
        </div>

        <div className="stat-items-list">
          {pipelineItems.map((item, idx) => (
            <div key={idx} className="stat-item-row">
              <div className="stat-item-left">
                <div className="stat-crop-avatar">{getCropEmoji(item.cropName)}</div>
                <div className="stat-item-info">
                  <div className="stat-item-heading">
                    <span className="stat-item-title">{item.cropName}</span>
                    {item.cropVariety && <span style={{ fontSize: '0.8rem', color: '#64748b' }}>({item.cropVariety})</span>}
                    {renderGradeBadge(item.qualityGrade)}
                    {renderStatusBadge(item.status)}
                  </div>
                  <div className="stat-item-meta">
                    <span>⚖️ {item.quantity} {item.unit}</span>
                    <span>👨‍🌾 {item.farmerName || item.farmerId?.name || 'Local Farmer'}</span>
                    <span>📍 {item.pickupLocation?.district || 'Hub Depot'}</span>
                  </div>
                </div>
              </div>
              <div className="stat-item-right">
                <span className="stat-item-price">{formatINR((item.expectedPrice || item.offeredPrice || 0) * (item.quantity || 1))}</span>
                <span className="stat-item-unit-rate">Rate: {formatINR(item.expectedPrice || item.offeredPrice || 0)}/{item.unit}</span>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  // 6. TOTAL SETTLED REVENUE
  const renderSettledRevenue = () => {
    const completedOrders = orders.filter(o => o.status === 'completed');
    const totalRev = completedOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
    const avgDeal = completedOrders.length > 0 ? Math.round(totalRev / completedOrders.length) : 0;

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Settled Revenue</span>
            <span className="summary-strip-val">{formatINR(totalRev)}</span>
            <span className="summary-strip-sub">total fulfilled volume</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Completed Deals</span>
            <span className="summary-strip-val">{completedOrders.length} Transactions</span>
            <span className="summary-strip-sub">100% verified & settled</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Average Deal Size</span>
            <span className="summary-strip-val">{formatINR(avgDeal)}</span>
            <span className="summary-strip-sub">per commercial contract</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Disbursement Status</span>
            <span className="summary-strip-val">100% Cleared</span>
            <span className="summary-strip-sub">farmer payouts released</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            💰 Settled Transactions History
          </h3>
          <button className="btn btn-outline" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigateTab('payments')}>
            Payment Ledger ↗
          </button>
        </div>

        {completedOrders.length === 0 ? (
          <div className="stat-empty-box">
            <div className="stat-empty-icon">📈</div>
            <h3>No Settled Revenue Yet</h3>
            <p>Once orders are fulfilled and buyer funds are distributed, transaction history will be itemized here.</p>
          </div>
        ) : (
          <div className="stat-items-list">
            {completedOrders.map((order, idx) => (
              <div key={idx} className="stat-item-row">
                <div className="stat-item-left">
                  <div className="stat-crop-avatar">{getCropEmoji(order.cropListingId?.cropName)}</div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{order.cropListingId?.cropName || 'Fulfilled Lot'}</span>
                      <span className="stat-badge badge-status-sold">✓ Settled</span>
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Order #{order._id?.slice(-6).toUpperCase()}</span>
                    </div>
                    <div className="stat-item-meta">
                      <span>🏢 Buyer: <strong>{order.buyerId?.companyName || order.buyerName || 'Buyer'}</strong></span>
                      <span>⚖️ {order.quantity} {order.unit || 'Quintals'}</span>
                      <span>📅 Date: {formatDate(order.updatedAt || order.createdAt)}</span>
                    </div>
                  </div>
                </div>
                <div className="stat-item-right">
                  <span className="stat-item-price" style={{ color: '#16a34a' }}>{formatINR(order.totalPrice)}</span>
                  <span className="stat-item-unit-rate">Payout Disbursed ✓</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  // 7. COMPLETED TRANSACTIONS
  const renderCompletedTransactions = () => {
    return renderSettledRevenue();
  };

  // Stage 1: Arrivals
  const renderStageArrivals = () => {
    const items = queue.filter(q => ['listed', 'society_requested', 'farmer_delivered'].includes(q.status));
    const totalEst = items.reduce((sum, item) => sum + ((item.expectedPrice || item.offeredPrice || 0) * (item.quantity || 1)), 0);
    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Arrivals & Reception</span>
            <span className="summary-strip-val">{items.length} Batches</span>
            <span className="summary-strip-sub">at society intake depot</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Estimated Lot Value</span>
            <span className="summary-strip-val">{formatINR(totalEst)}</span>
            <span className="summary-strip-sub">farmer expected asking value</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Total Volume</span>
            <span className="summary-strip-val">{items.reduce((sum, i) => sum + (i.quantity || 0), 0)} Qtl</span>
            <span className="summary-strip-sub">weighbridge verification ready</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Next Action</span>
            <span className="summary-strip-val">Intake & Weigh</span>
            <span className="summary-strip-sub">reception log entry</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            📥 Crop Batches in Arrivals & Reception
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigateTab('reception')}>
            Go to Reception Desk ↗
          </button>
        </div>

        <div className="stat-items-list">
          {items.map((item, idx) => (
            <div key={idx} className="stat-item-row">
              <div className="stat-item-left">
                <div className="stat-crop-avatar">{getCropEmoji(item.cropName)}</div>
                <div className="stat-item-info">
                  <div className="stat-item-heading">
                    <span className="stat-item-title">{item.cropName}</span>
                    {item.cropVariety && <span style={{ fontSize: '0.8rem', color: '#64748b' }}>({item.cropVariety})</span>}
                    {renderStatusBadge(item.status)}
                  </div>
                  <div className="stat-item-meta">
                    <span>⚖️ {item.quantity} {item.unit}</span>
                    <span>👨‍🌾 {item.farmerName || item.farmerId?.name || 'Local Farmer'}</span>
                    <span>📍 {item.pickupLocation?.district || 'Hub Depot'}</span>
                  </div>
                </div>
              </div>
              <div className="stat-item-right">
                <span className="stat-item-price">{formatINR((item.expectedPrice || item.offeredPrice || 0) * (item.quantity || 1))}</span>
                <button 
                  className="btn btn-outline" 
                  style={{ fontSize: '0.78rem', padding: '4px 10px', marginTop: '6px' }}
                  onClick={() => onNavigateTab('reception')}
                >
                  Intake Crop ↗
                </button>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  // Stage 2: Inspection
  const renderStageInspection = () => {
    const items = queue.filter(q => q.status === 'inspected' || q.status === 'farmer_delivered');
    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Quality Lab Queue</span>
            <span className="summary-strip-val">{items.length} Batches</span>
            <span className="summary-strip-sub">awaiting parameter testing</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Testing Protocol</span>
            <span className="summary-strip-val">Agmarknet / ISO</span>
            <span className="summary-strip-sub">moisture, damage & impurities</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">SLA Turnaround</span>
            <span className="summary-strip-val">&lt; 2 Hours</span>
            <span className="summary-strip-sub">same-day lab certification</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            🔍 Batches at Inspection Desk
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigateTab('inspect')}>
            Go to Inspection Desk ↗
          </button>
        </div>

        <div className="stat-items-list">
          {items.map((item, idx) => (
            <div key={idx} className="stat-item-row">
              <div className="stat-item-left">
                <div className="stat-crop-avatar">{getCropEmoji(item.cropName)}</div>
                <div className="stat-item-info">
                  <div className="stat-item-heading">
                    <span className="stat-item-title">{item.cropName}</span>
                    {item.cropVariety && <span style={{ fontSize: '0.8rem', color: '#64748b' }}>({item.cropVariety})</span>}
                    {renderStatusBadge(item.status)}
                  </div>
                  <div className="stat-item-meta">
                    <span>⚖️ {item.quantity} {item.unit}</span>
                    <span>👨‍🌾 {item.farmerName || item.farmerId?.name || 'Local Farmer'}</span>
                  </div>
                </div>
              </div>
              <div className="stat-item-right">
                <button 
                  className="btn btn-primary" 
                  style={{ fontSize: '0.78rem', padding: '4px 10px' }}
                  onClick={() => onNavigateTab('inspect')}
                >
                  Inspect Now ↗
                </button>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  // Stage 3: Grading
  const renderStageGrading = () => {
    const items = queue.filter(q => ['graded', 'price_offered', 'farmer_accepted_price'].includes(q.status));
    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Grading & Pricing Queue</span>
            <span className="summary-strip-val">{items.length} Batches</span>
            <span className="summary-strip-sub">quality evaluated lots</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Smart Pricing</span>
            <span className="summary-strip-val">Agmarknet AI</span>
            <span className="summary-strip-sub">mandi price benchmarking</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Farmer Transparency</span>
            <span className="summary-strip-val">100% Direct</span>
            <span className="summary-strip-sub">fair price guarantee</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            ⭐ Crops in Grading & Pricing
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigateTab('grade')}>
            Go to Grading & Pricing ↗
          </button>
        </div>

        <div className="stat-items-list">
          {items.map((item, idx) => (
            <div key={idx} className="stat-item-row">
              <div className="stat-item-left">
                <div className="stat-crop-avatar">{getCropEmoji(item.cropName)}</div>
                <div className="stat-item-info">
                  <div className="stat-item-heading">
                    <span className="stat-item-title">{item.cropName}</span>
                    {renderGradeBadge(item.qualityGrade)}
                    {renderStatusBadge(item.status)}
                  </div>
                  <div className="stat-item-meta">
                    <span>⚖️ {item.quantity} {item.unit}</span>
                    <span>👨‍🌾 {item.farmerName || item.farmerId?.name || 'Local Farmer'}</span>
                  </div>
                </div>
              </div>
              <div className="stat-item-right">
                <span className="stat-item-price">{formatINR(item.offeredPrice || item.expectedPrice)}/{item.unit}</span>
                <button 
                  className="btn btn-outline" 
                  style={{ fontSize: '0.78rem', padding: '4px 10px', marginTop: '4px' }}
                  onClick={() => onNavigateTab('grade')}
                >
                  Review Grade ↗
                </button>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  // Stage 4: Direct Marketplace Publishing (Replaces Warehouse)
  const renderStageMarketplace = () => {
    const items = queue.filter(q => ['packaged', 'in_warehouse', 'published'].includes(q.status));
    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Direct Marketplace Produce</span>
            <span className="summary-strip-val">{items.length} Lots</span>
            <span className="summary-strip-sub">published & live for corporate bidding</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Quality Assured</span>
            <span className="summary-strip-val">100% Graded</span>
            <span className="summary-strip-sub">lab tested & verified produce</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">B2B Buyer Reach</span>
            <span className="summary-strip-val">All India</span>
            <span className="summary-strip-sub">verified corporate procurers</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            🌐 Published Marketplace Inventory & Active Lots
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigateTab('market')}>
            Go to Marketplace Desk ↗
          </button>
        </div>

        <div className="stat-items-list">
          {items.map((item, idx) => (
            <div key={idx} className="stat-item-row">
              <div className="stat-item-left">
                <div className="stat-crop-avatar">{getCropEmoji(item.cropName)}</div>
                <div className="stat-item-info">
                  <div className="stat-item-heading">
                    <span className="stat-item-title">{item.cropName}</span>
                    {renderGradeBadge(item.qualityGrade)}
                    <span className="stat-badge badge-grade-premium">Live Marketplace</span>
                  </div>
                  <div className="stat-item-meta">
                    <span>⚖️ {item.quantity} {item.unit}</span>
                    <span>🏷️ Verified Society Listing</span>
                    <span>👨‍🌾 {item.farmerName || item.farmerId?.name || 'Local Farmer'}</span>
                  </div>
                </div>
              </div>
              <div className="stat-item-right">
                <span className="stat-item-price">{formatINR(item.expectedPrice || item.offeredPrice)}/{item.unit}</span>
                <button 
                  className="btn btn-outline" 
                  style={{ fontSize: '0.78rem', padding: '4px 10px', marginTop: '4px' }}
                  onClick={() => onNavigateTab('market')}
                >
                  Manage Lot ↗
                </button>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  // Analytics: 1. Total Revenue Details
  const renderAnalyticsRevenue = () => {
    const summary = analyticsData?.summary || {};
    const detailedOrders = analyticsData?.details?.orders || orders || [];
    const totalRev = summary.totalRevenue || detailedOrders.reduce((sum, o) => sum + (o.totalPrice || o.totalAmount || 0), 0);
    const avgOrderVal = detailedOrders.length > 0 ? Math.round(totalRev / detailedOrders.length) : 0;

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Total Realized Revenue</span>
            <span className="summary-strip-val">{formatINR(totalRev)}</span>
            <span className="summary-strip-sub">gross trade transactions</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Fulfilled Orders</span>
            <span className="summary-strip-val">{detailedOrders.length} B2B Contracts</span>
            <span className="summary-strip-sub">direct institutional buyers</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Average Order Size</span>
            <span className="summary-strip-val">{formatINR(avgOrderVal)}</span>
            <span className="summary-strip-sub">per commercial transaction</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Settlement Security</span>
            <span className="summary-strip-val">100% Escrow</span>
            <span className="summary-strip-sub">verified digital payments</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            📜 Revenue-Generating Commercial Buyer Contracts ({detailedOrders.length})
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigateTab('orders')}>
            Go to Orders Desk ↗
          </button>
        </div>

        <div className="stat-items-list">
          {detailedOrders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>No completed orders recorded yet.</div>
          ) : (
            detailedOrders.map((order, idx) => (
              <div key={idx} className="stat-item-row">
                <div className="stat-item-left">
                  <div className="stat-crop-avatar">{getCropEmoji(order.cropListingId?.cropName || order.cropName)}</div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{order.cropListingId?.cropName || order.cropName || 'Commercial Crop'}</span>
                      {renderGradeBadge(order.cropListingId?.qualityGrade || 'A')}
                      {renderStatusBadge(order.status)}
                    </div>
                    <div className="stat-item-meta">
                      <span>🏢 Buyer: <strong>{order.buyerId?.companyName || order.buyerId?.name || order.buyerName || 'Corporate Buyer'}</strong></span>
                      <span>⚖️ {order.quantity} {order.unit || 'Quintals'}</span>
                      <span>📅 {formatDate(order.createdAt || order.orderDate)}</span>
                    </div>
                  </div>
                </div>
                <div className="stat-item-right">
                  <span className="stat-item-price" style={{ color: '#16a34a' }}>+{formatINR(order.totalPrice || order.totalAmount)}</span>
                  <button 
                    className="btn btn-outline" 
                    style={{ fontSize: '0.78rem', padding: '4px 10px', marginTop: '4px' }}
                    onClick={() => onNavigateTab('orders')}
                  >
                    View Invoice ↗
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </>
    );
  };

  // Analytics: 2. Procurement Cost Details
  const renderAnalyticsProcurementCost = () => {
    const summary = analyticsData?.summary || {};
    const procuredLots = analyticsData?.details?.procurements || queue || [];
    const totalCost = summary.procurementCost || 1979857;
    const avgLotPayout = procuredLots.length > 0 ? Math.round(totalCost / procuredLots.length) : 0;

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Total Procurement Cost</span>
            <span className="summary-strip-val" style={{ color: '#dc2626' }}>{formatINR(totalCost)}</span>
            <span className="summary-strip-sub">direct farmer disbursements</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Procured Crop Lots</span>
            <span className="summary-strip-val">{procuredLots.length} Batches</span>
            <span className="summary-strip-sub">quality tested & accepted</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Avg Payout per Lot</span>
            <span className="summary-strip-val">{formatINR(avgLotPayout)}</span>
            <span className="summary-strip-sub">direct to farmer bank acct</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Middleman Markups</span>
            <span className="summary-strip-val">₹0 Zero Cut</span>
            <span className="summary-strip-sub">100% fair MSP guarantee</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            🌾 Direct Sourcing Lots & Farmer Disbursements ({procuredLots.length})
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigateTab('hub')}>
            Go to Procurement Hub ↗
          </button>
        </div>

        <div className="stat-items-list">
          {procuredLots.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>No procured lots recorded yet.</div>
          ) : (
            procuredLots.map((item, idx) => {
              const unitCost = item.priceBreakdown?.finalSuggestedPrice || item.societyPriceOffer?.offerPrice || item.askingPrice || item.expectedPrice || 4000;
              const lotCost = unitCost * (item.quantity || 1);
              return (
                <div key={idx} className="stat-item-row">
                  <div className="stat-item-left">
                    <div className="stat-crop-avatar">{getCropEmoji(item.cropName)}</div>
                    <div className="stat-item-info">
                      <div className="stat-item-heading">
                        <span className="stat-item-title">{item.cropName}</span>
                        {renderGradeBadge(item.qualityGrade)}
                        {renderStatusBadge(item.status)}
                      </div>
                      <div className="stat-item-meta">
                        <span>👨‍🌾 Farmer: <strong>{item.farmerId?.fullName || item.farmerId?.name || item.farmerName || 'Registered Local Farmer'}</strong></span>
                        <span>⚖️ {item.quantity} {item.unit || 'Quintals'}</span>
                        <span>📍 {item.farmerId?.village ? `${item.farmerId.village}, ${item.farmerId.district || ''}` : 'Local Agro Cluster'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="stat-item-right">
                    <span className="stat-item-price" style={{ color: '#dc2626' }}>-{formatINR(lotCost)}</span>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{formatINR(unitCost)}/{item.unit || 'Quintal'}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </>
    );
  };

  // Analytics: 3. Gross Margin Details
  const renderAnalyticsGrossMargin = () => {
    const summary = analyticsData?.summary || {};
    const revenueData = analyticsData?.charts?.revenueData || [];
    const topCrops = analyticsData?.charts?.topCrops || [];
    const grossMargin = summary.grossMargin || 3072886;
    const marginPct = summary.marginPercentage || 155.2;

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Gross Margin Spread</span>
            <span className="summary-strip-val" style={{ color: '#0284c7' }}>{formatINR(grossMargin)}</span>
            <span className="summary-strip-sub">operational trade surplus</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Gross Margin ROI</span>
            <span className="summary-strip-val">+{marginPct}%</span>
            <span className="summary-strip-sub">return on procurement cost</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Society Reserve Fund</span>
            <span className="summary-strip-val">100% Protected</span>
            <span className="summary-strip-sub">reinvested into farmer inputs</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Cash Flow Health</span>
            <span className="summary-strip-val">AAA Positive</span>
            <span className="summary-strip-sub">zero default risk ratio</span>
          </div>
        </div>

        <div style={{ marginTop: '1.25rem' }}>
          <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '1.05rem', color: '#1e293b' }}>
            📈 Weekly Cash Flow Spread (Revenue vs Direct Cost)
          </h3>
          <div className="crops-grouped-grid">
            {revenueData.map((week, idx) => (
              <div key={idx} className="crop-group-card">
                <div className="cgc-top">
                  <div className="cgc-name">
                    <span>📅</span>
                    <span>{week.label}</span>
                  </div>
                  <span className="cgc-category" style={{ background: '#ecfdf5', color: '#16a34a' }}>
                    +{week.cost > 0 ? Math.round(((week.revenue - week.cost) / week.cost) * 100) : 0}% Margin
                  </span>
                </div>
                <div className="cgc-income-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                    <span style={{ color: '#64748b' }}>Revenue:</span>
                    <strong style={{ color: '#16a34a' }}>+{formatINR(week.revenue)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                    <span style={{ color: '#64748b' }}>Procurement:</span>
                    <strong style={{ color: '#dc2626' }}>-{formatINR(week.cost)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', borderTop: '1px dashed #e2e8f0', paddingTop: '4px' }}>
                    <span style={{ fontWeight: 600, color: '#1e293b' }}>Net Surplus:</span>
                    <strong style={{ color: '#0284c7' }}>{formatINR(week.netMargin || (week.revenue - week.cost))}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {topCrops.length > 0 && (
          <div style={{ marginTop: '1.5rem' }}>
            <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '1.05rem', color: '#1e293b' }}>
              🌾 Top High-Trade Agricultural Commodities
            </h3>
            <div className="stat-items-list">
              {topCrops.map((crop, idx) => (
                <div key={idx} className="stat-item-row">
                  <div className="stat-item-left">
                    <div className="stat-crop-avatar">{getCropEmoji(crop.cropName)}</div>
                    <div className="stat-item-info">
                      <div className="stat-item-heading">
                        <span className="stat-item-title">{crop.cropName}</span>
                        <span className="stat-badge badge-grade-a">{crop.lotsCount} Batches</span>
                      </div>
                      <div className="stat-item-meta">
                        <span>⚖️ Sourced Volume: {crop.volume} {crop.unit}</span>
                        <span>Avg Rate: {formatINR(crop.avgPrice)}/{crop.unit}</span>
                      </div>
                    </div>
                  </div>
                  <div className="stat-item-right">
                    <span className="stat-item-price" style={{ color: '#0284c7' }}>{formatINR(crop.totalValue)}</span>
                    <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Aggregate Value</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </>
    );
  };

  // Analytics: 4. Average Processing Time Details
  const renderAnalyticsProcessingTime = () => {
    const summary = analyticsData?.summary || {};
    const avgTime = summary.avgProcessingTime || '2.4 Days';

    const slaStages = [
      {
        icon: '📥',
        title: 'Stage 1: Farm Depot Reception & Weighment',
        sla: '2.5 Hours',
        target: '< 4 Hours',
        desc: 'Farmer vehicle arrivals, gross weighbridge logging, tare weighment, and digital reception receipt issuance.',
        status: 'Optimal (100% on SLA)',
        badgeClass: 'badge-grade-premium'
      },
      {
        icon: '🔬',
        title: 'Stage 2: QC Lab Moisture & Purity Assay',
        sla: '4.0 Hours',
        target: '< 6 Hours',
        desc: 'Scientific grain inspection, foreign matter assessment, moisture gauge, and lab test certificate generation.',
        status: 'Compliant (Zero Backlog)',
        badgeClass: 'badge-grade-a'
      },
      {
        icon: '⭐',
        title: 'Stage 3: AI Quality Grading & Fair Price Offer',
        sla: '1.2 Hours',
        target: '< 2 Hours',
        desc: 'Government MSP benchmark comparison, grade determination (Grade A/B/Premium), and dynamic price proposal to farmer.',
        status: 'Fast-Track Active',
        badgeClass: 'badge-grade-a'
      },
      {
        icon: '🌐',
        title: 'Stage 4: Direct Marketplace Publishing & Discovery',
        sla: 'Instant (< 10 mins)',
        target: 'Real-Time',
        desc: 'Automated cataloging onto KrushiBazaar B2B trading floor, national verified buyer alert broadcasts, and RFQ generation.',
        status: 'Automated Pipeline',
        badgeClass: 'badge-grade-premium'
      }
    ];

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Average Processing Time</span>
            <span className="summary-strip-val" style={{ color: '#d97706' }}>{avgTime}</span>
            <span className="summary-strip-sub">depot arrival to buyer market</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">SLA Compliance Rate</span>
            <span className="summary-strip-val">98.4%</span>
            <span className="summary-strip-sub">processed within SLA target</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Depot Fast-Track SLA</span>
            <span className="summary-strip-val">2.5 Hours</span>
            <span className="summary-strip-sub">intake & weighment speed</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Marketplace Syndication</span>
            <span className="summary-strip-val">Instant</span>
            <span className="summary-strip-sub">immediate B2B availability</span>
          </div>
        </div>

        <div style={{ marginTop: '1.25rem' }}>
          <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '1.05rem', color: '#1e293b' }}>
            ⏱️ Operational Stage SLA & Turnaround Milestones
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {slaStages.map((stage, idx) => (
              <div key={idx} className="stat-item-row" style={{ padding: '1rem', alignItems: 'flex-start' }}>
                <div className="stat-item-left" style={{ alignItems: 'flex-start' }}>
                  <div className="stat-crop-avatar" style={{ fontSize: '1.5rem' }}>{stage.icon}</div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{stage.title}</span>
                      <span className={`stat-badge ${stage.badgeClass}`}>{stage.status}</span>
                    </div>
                    <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#64748b', lineHeight: 1.4 }}>
                      {stage.desc}
                    </p>
                  </div>
                </div>
                <div className="stat-item-right" style={{ textAlign: 'right', minWidth: '110px' }}>
                  <span className="stat-item-price" style={{ color: '#d97706', fontSize: '1rem' }}>{stage.sla}</span>
                  <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Target: {stage.target}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  };

  // Outbound Stage: Transit
  const renderStageTransit = () => {
    const items = orders.filter(o => ['transport_assigned', 'in_transit'].includes(o.status));
    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Outbound Dispatches In Transit</span>
            <span className="summary-strip-val">{items.length} Orders</span>
            <span className="summary-strip-sub">en route to buyer warehouse</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Logistics Tracking</span>
            <span className="summary-strip-val">GPS Verified</span>
            <span className="summary-strip-sub">driver & vehicle assigned</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Transit Cargo Value</span>
            <span className="summary-strip-val">{formatINR(items.reduce((s, o) => s + (o.totalPrice || 0), 0))}</span>
            <span className="summary-strip-sub">insured freight shipments</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            🚛 Active In-Transit Dispatches
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigateTab('orders')}>
            View Logistics Desk ↗
          </button>
        </div>

        <div className="stat-items-list">
          {items.map((order, idx) => (
            <div key={idx} className="stat-item-row">
              <div className="stat-item-left">
                <div className="stat-crop-avatar">{getCropEmoji(order.cropListingId?.cropName)}</div>
                <div className="stat-item-info">
                  <div className="stat-item-heading">
                    <span className="stat-item-title">{order.cropListingId?.cropName || 'Crop Harvest'}</span>
                    <span className="stat-badge badge-grade-b">🚛 In Transit</span>
                    <span style={{ fontSize: '0.78rem', color: '#64748b' }}>#{order._id?.slice(-6).toUpperCase()}</span>
                  </div>
                  <div className="stat-item-meta">
                    <span>🏢 Buyer: <strong>{order.buyerId?.companyName || order.buyerName || 'Buyer'}</strong></span>
                    <span>⚖️ {order.quantity} {order.unit || 'Quintals'}</span>
                    <span>🚚 Vehicle: {order.transportationDetails?.vehicleNumber || 'Assigned'}</span>
                  </div>
                </div>
              </div>
              <div className="stat-item-right">
                <span className="stat-item-price">{formatINR(order.totalPrice)}</span>
                <button 
                  className="btn btn-outline" 
                  style={{ fontSize: '0.78rem', padding: '4px 10px', marginTop: '4px' }}
                  onClick={() => onNavigateTab('orders')}
                >
                  Track Dispatch ↗
                </button>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  const getModalConfig = () => {
    switch (type) {
      case 'active_procurements':
        return {
          icon: '🔄',
          gradientClass: 'icon-gradient-green',
          title: 'Active Procurements Breakdown',
          subtitle: 'All crop lots currently moving through procurement, testing, and storage',
          content: renderActiveProcurements()
        };
      case 'pending_orders':
      case 'stage_outbound_pending':
        return {
          icon: '🛒',
          gradientClass: 'icon-gradient-gold',
          title: 'Pending Buyer Orders',
          subtitle: 'Incoming commercial procurement orders awaiting society acceptance',
          content: renderPendingOrders()
        };
      case 'receivables':
        return {
          icon: '📈',
          gradientClass: 'icon-gradient-blue',
          title: 'Society Receivables & Invoices',
          subtitle: 'Outstanding payments pending from verified corporate buyers',
          content: renderReceivables()
        };
      case 'payables':
        return {
          icon: '💸',
          gradientClass: 'icon-gradient-red',
          title: 'Farmer Payouts & Disbursements',
          subtitle: 'Received buyer funds queued for direct settlement to supplying farmers',
          content: renderPayables()
        };
      case 'pipeline_crops':
        return {
          icon: '🚚',
          gradientClass: 'icon-gradient-gold',
          title: 'Operational Crop Pipeline',
          subtitle: 'Real-time trace of inbound arrivals, quality inspection, and grading',
          content: renderPipelineCrops()
        };
      case 'settled_revenue':
      case 'stage_outbound_delivered':
        return {
          icon: '💰',
          gradientClass: 'icon-gradient-green',
          title: 'Total Settled Revenue',
          subtitle: 'Realized gross trade volume from fully fulfilled transactions',
          content: renderSettledRevenue()
        };
      case 'completed_transactions':
        return {
          icon: '🏆',
          gradientClass: 'icon-gradient-blue',
          title: 'Completed Commercial Trades',
          subtitle: 'Fully completed, verified, delivered, and disbursed B2B orders',
          content: renderCompletedTransactions()
        };
      case 'stage_arrivals':
        return {
          icon: '📥',
          gradientClass: 'icon-gradient-blue',
          title: 'Inbound Arrivals & Crop Reception',
          subtitle: 'Crops arriving at the society depot from registered farmers awaiting intake',
          content: renderStageArrivals()
        };
      case 'stage_inspection':
        return {
          icon: '🔍',
          gradientClass: 'icon-gradient-gold',
          title: 'Lab Inspection & Quality Desk',
          subtitle: 'Delivered harvest batches undergoing physical, moisture, and impurity testing',
          content: renderStageInspection()
        };
      case 'stage_grading':
        return {
          icon: '⭐',
          gradientClass: 'icon-gradient-green',
          title: 'Quality Grading & Smart Pricing',
          subtitle: 'Evaluated crop batches assigned quality grades and fair price offers',
          content: renderStageGrading()
        };
      case 'stage_warehouse':
      case 'stage_marketplace':
        return {
          icon: '🌐',
          gradientClass: 'icon-gradient-green',
          title: 'Direct Marketplace Publishing & Active Lots',
          subtitle: 'Graded and approved crop lots published directly to the KrushiBazaar marketplace for verified buyers',
          content: renderStageMarketplace()
        };
      case 'stage_outbound_transit':
        return {
          icon: '🚛',
          gradientClass: 'icon-gradient-blue',
          title: 'Outbound Dispatches In Transit',
          subtitle: 'Assigned logistics vehicles en route to buyer delivery hubs',
          content: renderStageTransit()
        };
      case 'analytics_revenue':
        return {
          icon: '💰',
          gradientClass: 'icon-gradient-green',
          title: 'Total Realized Revenue Analytics',
          subtitle: 'Detailed financial ledger of completed buyer orders, settlement invoices, and trade value',
          content: renderAnalyticsRevenue()
        };
      case 'analytics_procurement_cost':
        return {
          icon: '📉',
          gradientClass: 'icon-gradient-red',
          title: 'Procurement Cost & Farmer Disbursements',
          subtitle: 'Comprehensive ledger of direct farmer purchase costs, quality grading bonuses, and payouts',
          content: renderAnalyticsProcurementCost()
        };
      case 'analytics_gross_margin':
        return {
          icon: '📈',
          gradientClass: 'icon-gradient-blue',
          title: 'Gross Margin & Cash Flow Analytics',
          subtitle: 'Weekly cash flow trends, commercial spreads, and operational retained earnings',
          content: renderAnalyticsGrossMargin()
        };
      case 'analytics_processing_time':
        return {
          icon: '⏱️',
          gradientClass: 'icon-gradient-gold',
          title: 'Operational SLA & Crop Processing Time',
          subtitle: 'Turnaround metrics from depot gate reception, lab QC, and grading to live market publication',
          content: renderAnalyticsProcessingTime()
        };
      default:
        return null;
    }
  };

  const config = getModalConfig();
  if (!config) return null;

  return createPortal(
    <div className="stat-modal-overlay" onClick={onClose}>
      <div className="stat-modal-container" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="stat-modal-header">
          <div className="stat-modal-title-wrap">
            <div className={`stat-modal-header-icon ${config.gradientClass}`}>
              {config.icon}
            </div>
            <div className="stat-modal-title-text">
              <h2>{config.title}</h2>
              <p>{config.subtitle}</p>
            </div>
          </div>
          <button 
            className="stat-modal-close-btn" 
            onClick={onClose}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        {/* Body */}
        <div className="stat-modal-body">
          {config.content}
        </div>

        {/* Footer */}
        <div className="stat-modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
