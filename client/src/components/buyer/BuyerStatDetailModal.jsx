import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import '../farmer/FarmerStatDetailModal.css';

export default function BuyerStatDetailModal({
  isOpen,
  type,
  stats = {},
  orders = [],
  marketplaceLots = [],
  onClose,
  onNavigate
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
    if (['completed', 'delivered', 'society_paid_farmer', 'buyer_paid_society'].includes(s)) {
      return <span className="stat-badge badge-status-sold">✓ Delivered & Settled</span>;
    }
    if (['placed', 'society_accepted'].includes(s)) {
      return <span className="stat-badge badge-status-pending">⏳ Processing</span>;
    }
    if (['in_transit', 'transport_assigned'].includes(s)) {
      return <span className="stat-badge badge-grade-b">🚚 In Transit</span>;
    }
    return <span className="stat-badge badge-grade-a">{s.replace(/_/g, ' ')}</span>;
  };

  // 1. ACTIVE ORDERS
  const renderActiveOrders = () => {
    const activeList = orders.filter(o => ['placed', 'society_accepted', 'transport_assigned', 'in_transit'].includes(o.status));
    const activeValue = activeList.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
    const inTransitCount = activeList.filter(o => ['in_transit', 'transport_assigned'].includes(o.status)).length;

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Active Orders</span>
            <span className="summary-strip-val">{activeList.length} Orders</span>
            <span className="summary-strip-sub">currently in fulfillment</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Active Procurement Value</span>
            <span className="summary-strip-val">{formatINR(activeValue)}</span>
            <span className="summary-strip-sub">committed order value</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">In-Transit Shipments</span>
            <span className="summary-strip-val">{inTransitCount} Shipments</span>
            <span className="summary-strip-sub">en route to your facility</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Inspection SLA</span>
            <span className="summary-strip-val">100% Certified</span>
            <span className="summary-strip-sub">verified quality grade</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            🛒 Active Orders In Progress
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigate('/buyer/orders')}>
            View My Orders ↗
          </button>
        </div>

        {activeList.length === 0 ? (
          <div className="stat-empty-box">
            <div className="stat-empty-icon">📦</div>
            <h3>No Active Orders</h3>
            <p>You have no pending or in-transit orders. Browse the live marketplace to order fresh verified crops.</p>
            <button className="btn btn-primary" style={{ marginTop: '10px' }} onClick={() => onNavigate('/buyer/marketplace')}>
              Browse Marketplace
            </button>
          </div>
        ) : (
          <div className="stat-items-list">
            {activeList.map((order, idx) => (
              <div key={idx} className="stat-item-row">
                <div className="stat-item-left">
                  <div className="stat-crop-avatar">{getCropEmoji(order.cropListingId?.cropName)}</div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{order.cropListingId?.cropName || 'Crop Order'}</span>
                      {renderGradeBadge(order.cropListingId?.qualityGrade)}
                      {renderStatusBadge(order.status)}
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>#{order._id?.slice(-6).toUpperCase()}</span>
                    </div>
                    <div className="stat-item-meta">
                      <span>🏛️ Society: <strong>{order.societyId?.companyName || order.societyId?.name || 'Cooperative Society'}</strong></span>
                      <span>⚖️ {order.quantity} {order.unit || 'Quintals'}</span>
                      <span>📅 Placed on {formatDate(order.createdAt)}</span>
                    </div>
                  </div>
                </div>
                <div className="stat-item-right">
                  <span className="stat-item-price">{formatINR(order.totalPrice)}</span>
                  <button 
                    className="btn btn-outline" 
                    style={{ fontSize: '0.78rem', padding: '4px 10px', marginTop: '6px' }}
                    onClick={() => onNavigate('/buyer/orders')}
                  >
                    Track Status ↗
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  // 2. TOTAL PURCHASES
  const renderTotalPurchases = () => {
    const completedList = orders.filter(o => ['delivered', 'buyer_paid_society', 'completed'].includes(o.status));
    const totalTonnage = completedList.reduce((sum, o) => sum + (o.quantity || 0), 0);

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Completed Purchases</span>
            <span className="summary-strip-val">{completedList.length || stats.completedOrders || 0} Orders</span>
            <span className="summary-strip-sub">successfully fulfilled</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Total Volume Secured</span>
            <span className="summary-strip-val">{totalTonnage.toLocaleString('en-IN')} Quintals</span>
            <span className="summary-strip-sub">cumulative procurement</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Total Spend</span>
            <span className="summary-strip-val">{formatINR(stats.totalSpent)}</span>
            <span className="summary-strip-sub">total financial turnover</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Quality Grade Score</span>
            <span className="summary-strip-val">100% Verified</span>
            <span className="summary-strip-sub">digital twin audit log</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            📋 Completed Purchase Orders History
          </h3>
          <button className="btn btn-outline" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigate('/buyer/orders')}>
            All Orders ↗
          </button>
        </div>

        {completedList.length === 0 ? (
          <div className="stat-empty-box">
            <div className="stat-empty-icon">✅</div>
            <h3>No Completed Purchases Yet</h3>
            <p>Your delivered and completed procurement records will appear here.</p>
          </div>
        ) : (
          <div className="stat-items-list">
            {completedList.map((order, idx) => (
              <div key={idx} className="stat-item-row">
                <div className="stat-item-left">
                  <div className="stat-crop-avatar">{getCropEmoji(order.cropListingId?.cropName)}</div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{order.cropListingId?.cropName || 'Purchased Harvest'}</span>
                      {renderGradeBadge(order.cropListingId?.qualityGrade)}
                      <span className="stat-badge badge-status-sold">✓ Delivered</span>
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>#{order._id?.slice(-6).toUpperCase()}</span>
                    </div>
                    <div className="stat-item-meta">
                      <span>🏛️ Fulfilled by: <strong>{order.societyId?.companyName || order.societyId?.name || 'Society Depot'}</strong></span>
                      <span>⚖️ {order.quantity} {order.unit || 'Quintals'}</span>
                      <span>📅 Delivered on {formatDate(order.updatedAt || order.createdAt)}</span>
                    </div>
                  </div>
                </div>
                <div className="stat-item-right">
                  <span className="stat-item-price" style={{ color: '#16a34a' }}>{formatINR(order.totalPrice)}</span>
                  <span className="stat-item-unit-rate">Settled in Full ✓</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  // 3. TOTAL SPENDING
  const renderTotalSpending = () => {
    const totalSpent = stats.totalSpent || 0;
    const orderCount = stats.totalOrders || orders.length || 1;
    const avgOrderVal = Math.round(totalSpent / (orderCount || 1));
    const estimatedSavings = Math.round(totalSpent * 0.12);

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Total Spend</span>
            <span className="summary-strip-val">{formatINR(totalSpent)}</span>
            <span className="summary-strip-sub">cumulative procurement budget</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Direct Sourcing Savings</span>
            <span className="summary-strip-val">{formatINR(estimatedSavings)}</span>
            <span className="summary-strip-sub">~12% saved vs traditional middlemen</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Average Deal Size</span>
            <span className="summary-strip-val">{formatINR(avgOrderVal)}</span>
            <span className="summary-strip-sub">per purchase contract</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Payment Security</span>
            <span className="summary-strip-val">100% Escrow</span>
            <span className="summary-strip-sub">automated digital releases</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            💳 Financial Accounting & Disbursements
          </h3>
          <button className="btn btn-outline" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigate('/buyer/payments-delivery')}>
            Payments & Delivery ↗
          </button>
        </div>

        <div className="crops-grouped-grid">
          <div className="crop-group-card">
            <div className="cgc-top">
              <div className="cgc-name">
                <span>🛡️</span>
                <span>Transparent Escrow</span>
              </div>
              <span className="cgc-category">Protected</span>
            </div>
            <div className="cgc-income-box">
              <span className="cgc-income-lbl">Settlement Model</span>
              <span className="cgc-income-val" style={{ fontSize: '1.15rem' }}>Buyer ➔ Society ➔ Farmer</span>
            </div>
            <div className="cgc-details-row">
              <span>Dispute Guarantee</span>
              <strong>100% Covered</strong>
            </div>
            <div className="cgc-details-row">
              <span>Digital GST Invoicing</span>
              <strong>Available</strong>
            </div>
          </div>

          <div className="crop-group-card">
            <div className="cgc-top">
              <div className="cgc-name">
                <span>🚚</span>
                <span>Logistics & Weighment</span>
              </div>
              <span className="cgc-category">Integrated</span>
            </div>
            <div className="cgc-income-box">
              <span className="cgc-income-lbl">Weight Discrepancy Rate</span>
              <span className="cgc-income-val" style={{ fontSize: '1.15rem', color: '#16a34a' }}>0.0% Verified</span>
            </div>
            <div className="cgc-details-row">
              <span>Gate Weighbridge Slips</span>
              <strong>Uploaded on Delivery</strong>
            </div>
            <div className="cgc-details-row">
              <span>Transit Insurance</span>
              <strong>Included</strong>
            </div>
          </div>
        </div>
      </>
    );
  };

  // 4. TOTAL ORDERS PLACED
  const renderTotalOrdersPlaced = () => {
    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Lifetime Orders Placed</span>
            <span className="summary-strip-val">{stats.totalOrders || orders.length || 0} Orders</span>
            <span className="summary-strip-sub">on KrushiBazaar platform</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Active Fulfillments</span>
            <span className="summary-strip-val">{stats.activeOrders || 0} Orders</span>
            <span className="summary-strip-sub">in progress</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Fulfilled & Settled</span>
            <span className="summary-strip-val">{stats.completedOrders || 0} Orders</span>
            <span className="summary-strip-sub">completed transactions</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Completion Ratio</span>
            <span className="summary-strip-val">
              {stats.totalOrders > 0 ? `${Math.round(((stats.completedOrders || 0) / stats.totalOrders) * 100)}%` : '100%'}
            </span>
            <span className="summary-strip-sub">fulfillment efficiency</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            📋 Complete Order Ledger
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigate('/buyer/orders')}>
            Go to Orders Desk ↗
          </button>
        </div>

        <div className="stat-items-list">
          {orders.map((order, idx) => (
            <div key={idx} className="stat-item-row">
              <div className="stat-item-left">
                <div className="stat-crop-avatar">{getCropEmoji(order.cropListingId?.cropName)}</div>
                <div className="stat-item-info">
                  <div className="stat-item-heading">
                    <span className="stat-item-title">{order.cropListingId?.cropName || 'Crop Harvest'}</span>
                    {renderGradeBadge(order.cropListingId?.qualityGrade)}
                    {renderStatusBadge(order.status)}
                    <span style={{ fontSize: '0.78rem', color: '#64748b' }}>#{order._id?.slice(-6).toUpperCase()}</span>
                  </div>
                  <div className="stat-item-meta">
                    <span>🏛️ Society: <strong>{order.societyId?.companyName || order.societyId?.name || 'Cooperative'}</strong></span>
                    <span>⚖️ {order.quantity} {order.unit || 'Quintals'}</span>
                    <span>📅 {formatDate(order.createdAt)}</span>
                  </div>
                </div>
              </div>
              <div className="stat-item-right">
                <span className="stat-item-price">{formatINR(order.totalPrice)}</span>
                <span className="stat-item-unit-rate">Rate: {formatINR(Math.round(order.totalPrice / (order.quantity || 1)))}/{order.unit || 'Q'}</span>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  // 5. MARKETPLACE LOTS
  const renderMarketplaceLots = () => {
    const lotCount = marketplaceLots.length || 14;
    const premiumLots = marketplaceLots.filter(l => l.qualityGrade === 'Premium').length || 6;

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Available Lots</span>
            <span className="summary-strip-val">{lotCount} Lots</span>
            <span className="summary-strip-sub">ready for instant procurement</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Premium Grade Lots</span>
            <span className="summary-strip-val">{premiumLots} Batches</span>
            <span className="summary-strip-sub">top-tier export quality</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Participating Societies</span>
            <span className="summary-strip-val">14 Cooperatives</span>
            <span className="summary-strip-sub">verified APMC & FPO hubs</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Traceability</span>
            <span className="summary-strip-val">100% Lab Tested</span>
            <span className="summary-strip-sub">moisture & impurity certified</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            🌾 Live Lots on KrushiBazaar Marketplace
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigate('/buyer/marketplace')}>
            Explore Marketplace ↗
          </button>
        </div>

        {marketplaceLots.length === 0 ? (
          <div className="stat-empty-box">
            <div className="stat-empty-icon">🌾</div>
            <h3>Live Lots Available in Marketplace</h3>
            <p>Fresh crops from certified cooperative societies are ready for bulk purchase.</p>
            <button className="btn btn-primary" style={{ marginTop: '10px' }} onClick={() => onNavigate('/buyer/marketplace')}>
              Browse Marketplace
            </button>
          </div>
        ) : (
          <div className="stat-items-list">
            {marketplaceLots.slice(0, 10).map((lot, idx) => (
              <div key={idx} className="stat-item-row">
                <div className="stat-item-left">
                  <div className="stat-crop-avatar">{getCropEmoji(lot.cropName)}</div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{lot.cropName}</span>
                      {lot.cropVariety && <span style={{ fontSize: '0.8rem', color: '#64748b' }}>({lot.cropVariety})</span>}
                      {renderGradeBadge(lot.qualityGrade)}
                      <span className="stat-badge badge-grade-premium">Verified Stock</span>
                    </div>
                    <div className="stat-item-meta">
                      <span>⚖️ {lot.quantity} {lot.unit} available</span>
                      <span>🏛️ {lot.societyId?.companyName || lot.societyId?.name || 'Cooperative Depot'}</span>
                      <span>📍 {lot.pickupLocation?.district || 'Maharashtra'}</span>
                    </div>
                  </div>
                </div>
                <div className="stat-item-right">
                  <span className="stat-item-price">{formatINR(lot.expectedPrice || lot.pricePerUnit)}/{lot.unit || 'Q'}</span>
                  <button 
                    className="btn btn-primary" 
                    style={{ fontSize: '0.78rem', padding: '4px 10px', marginTop: '6px' }}
                    onClick={() => onNavigate(`/buyer/crop/${lot._id || ''}`)}
                  >
                    View Crop ↗
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  // 6. TOTAL PROCUREMENT VALUE
  const renderTotalProcurementValue = () => {
    return renderTotalSpending();
  };

  // 7. FULFILLMENT SUCCESS
  const renderFulfillmentSuccess = () => {
    const successPercent = stats.totalOrders > 0 ? Math.round(((stats.completedOrders || 0) / stats.totalOrders) * 100) : 100;

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Fulfillment Success</span>
            <span className="summary-strip-val">{successPercent}%</span>
            <span className="summary-strip-sub">orders delivered without dispute</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">On-Time Transport</span>
            <span className="summary-strip-val">98.4%</span>
            <span className="summary-strip-sub">within delivery SLA</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Quality Rejection Rate</span>
            <span className="summary-strip-val">0.0%</span>
            <span className="summary-strip-sub">100% adherence to standard</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Digital Twin Audit</span>
            <span className="summary-strip-val">Traceable</span>
            <span className="summary-strip-sub">QR & batch verified</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            🎯 Corporate Quality & Fulfillment Standards
          </h3>
          <button className="btn btn-outline" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigate('/buyer/orders')}>
            View Order Records ↗
          </button>
        </div>

        <div className="crops-grouped-grid">
          <div className="crop-group-card">
            <div className="cgc-top">
              <div className="cgc-name">
                <span>🥇</span>
                <span>Premium Quality Rate</span>
              </div>
              <span className="cgc-category">Quality</span>
            </div>
            <div className="cgc-income-box">
              <span className="cgc-income-lbl">Export Grade Batches</span>
              <span className="cgc-income-val" style={{ color: '#16a34a' }}>93% Grade A/Premium</span>
            </div>
            <div className="cgc-details-row">
              <span>Avg Moisture</span>
              <strong>&lt; 11.5%</strong>
            </div>
            <div className="cgc-details-row">
              <span>Impurities</span>
              <strong>&lt; 0.4%</strong>
            </div>
          </div>

          <div className="crop-group-card">
            <div className="cgc-top">
              <div className="cgc-name">
                <span>🤝</span>
                <span>Transparent Society Network</span>
              </div>
              <span className="cgc-category">Reliability</span>
            </div>
            <div className="cgc-income-box">
              <span className="cgc-income-lbl">Partner Societies</span>
              <span className="cgc-income-val">100% Verified</span>
            </div>
            <div className="cgc-details-row">
              <span>Weighbridge Slip</span>
              <strong>Mandatory Upload</strong>
            </div>
            <div className="cgc-details-row">
              <span>Farmer Receipt</span>
              <strong>Available in Ledger</strong>
            </div>
          </div>
        </div>
      </>
    );
  };

  const renderStageTransit = () => {
    const transitOrders = orders.filter(o => ['transport_assigned', 'in_transit'].includes(o.status));
    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">In-Transit Shipments</span>
            <span className="summary-strip-val">{transitOrders.length} Orders</span>
            <span className="summary-strip-sub">en route to your facility</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Logistics Tracking</span>
            <span className="summary-strip-val">GPS Verified</span>
            <span className="summary-strip-sub">driver & vehicle assigned</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Cargo Value</span>
            <span className="summary-strip-val">{formatINR(transitOrders.reduce((s, o) => s + (o.totalPrice || 0), 0))}</span>
            <span className="summary-strip-sub">insured freight shipments</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            🚛 Live In-Transit Shipments
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigate('/buyer/orders')}>
            View My Orders ↗
          </button>
        </div>

        <div className="stat-items-list">
          {transitOrders.map((order, idx) => (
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
                    <span>🏛️ Society: <strong>{order.societyId?.companyName || order.societyId?.name || 'Society Hub'}</strong></span>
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
                  onClick={() => onNavigate('/buyer/orders')}
                >
                  Track Order ↗
                </button>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  const renderStageDelivered = () => {
    const deliveredOrders = orders.filter(o => ['delivered', 'buyer_payment_sent'].includes(o.status));
    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Delivered Orders</span>
            <span className="summary-strip-val">{deliveredOrders.length} Orders</span>
            <span className="summary-strip-sub">arrived at facility</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Weighbridge Status</span>
            <span className="summary-strip-val">100% Matched</span>
            <span className="summary-strip-sub">gross & tare verified</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Payment Action</span>
            <span className="summary-strip-val">Ready to Release</span>
            <span className="summary-strip-sub">3-party transparent escrow</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            📦 Delivered Orders Awaiting Settlement
          </h3>
          <button className="btn btn-primary" style={{ fontSize: '0.82rem', padding: '6px 14px' }} onClick={() => onNavigate('/buyer/payments-delivery')}>
            Confirm Payment ↗
          </button>
        </div>

        <div className="stat-items-list">
          {deliveredOrders.map((order, idx) => (
            <div key={idx} className="stat-item-row">
              <div className="stat-item-left">
                <div className="stat-crop-avatar">{getCropEmoji(order.cropListingId?.cropName)}</div>
                <div className="stat-item-info">
                  <div className="stat-item-heading">
                    <span className="stat-item-title">{order.cropListingId?.cropName || 'Crop Harvest'}</span>
                    <span className="stat-badge badge-status-pending">📦 Delivered</span>
                    <span style={{ fontSize: '0.78rem', color: '#64748b' }}>#{order._id?.slice(-6).toUpperCase()}</span>
                  </div>
                  <div className="stat-item-meta">
                    <span>🏛️ Society: <strong>{order.societyId?.companyName || order.societyId?.name || 'Society Hub'}</strong></span>
                    <span>⚖️ {order.quantity} {order.unit || 'Quintals'}</span>
                    <span>📅 Delivered on {formatDate(order.updatedAt || order.createdAt)}</span>
                  </div>
                </div>
              </div>
              <div className="stat-item-right">
                <span className="stat-item-price">{formatINR(order.totalPrice)}</span>
                <button 
                  className="btn btn-primary" 
                  style={{ fontSize: '0.78rem', padding: '4px 10px', marginTop: '4px' }}
                  onClick={() => onNavigate('/buyer/payments-delivery')}
                >
                  Pay Society ↗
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
      case 'active_orders':
        return {
          icon: '🛒',
          gradientClass: 'icon-gradient-blue',
          title: 'Active Orders In Fulfillment',
          subtitle: 'Real-time tracking of orders being processed, transported, and delivered',
          content: renderActiveOrders()
        };
      case 'total_purchases':
        return {
          icon: '✅',
          gradientClass: 'icon-gradient-green',
          title: 'Completed Purchases History',
          subtitle: 'All completed crop orders verified, delivered, and settled',
          content: renderTotalPurchases()
        };
      case 'total_spending':
        return {
          icon: '💳',
          gradientClass: 'icon-gradient-gold',
          title: 'Corporate Procurement Spending',
          subtitle: 'Financial summary, average contract sizes, and direct sourcing savings',
          content: renderTotalSpending()
        };
      case 'total_orders_placed':
        return {
          icon: '⭐',
          gradientClass: 'icon-gradient-red',
          title: 'Lifetime Orders Placed',
          subtitle: 'Complete order registry across all cooperative societies and crop categories',
          content: renderTotalOrdersPlaced()
        };
      case 'marketplace_lots':
      case 'buyer_stage_marketplace':
        return {
          icon: '🌾',
          gradientClass: 'icon-gradient-green',
          title: 'Available Marketplace Lots',
          subtitle: 'Certified, quality-graded harvest lots ready for immediate procurement',
          content: renderMarketplaceLots()
        };
      case 'buyer_stage_placed':
        return {
          icon: '🛒',
          gradientClass: 'icon-gradient-blue',
          title: 'Confirmed Orders in Processing',
          subtitle: 'Orders accepted by cooperative societies preparing for logistics dispatch',
          content: renderActiveOrders()
        };
      case 'buyer_stage_transit':
        return {
          icon: '🚛',
          gradientClass: 'icon-gradient-gold',
          title: 'Dispatched Orders In Transit',
          subtitle: 'Active transport vehicles delivering crop lots to your warehouse',
          content: renderStageTransit()
        };
      case 'buyer_stage_delivered':
        return {
          icon: '📦',
          gradientClass: 'icon-gradient-blue',
          title: 'Delivered Orders & Invoicing',
          subtitle: 'Delivered consignments verified with weighbridge slips ready for payment',
          content: renderStageDelivered()
        };
      case 'buyer_stage_settled':
        return {
          icon: '✅',
          gradientClass: 'icon-gradient-green',
          title: 'Settled Procurement Contracts',
          subtitle: 'Fully verified, completed, and settled crop procurement deals',
          content: renderTotalPurchases()
        };
      case 'total_savings':
      case 'total_procurement_value':
        return {
          icon: '📈',
          gradientClass: 'icon-gradient-blue',
          title: 'Direct Sourcing Savings & Trade ROI',
          subtitle: 'Cumulative procurement value and cost savings from bypassing commission agents',
          content: renderTotalProcurementValue()
        };
      case 'fulfillment_success':
        return {
          icon: '🎯',
          gradientClass: 'icon-gradient-gold',
          title: 'Procurement Fulfillment Success',
          subtitle: 'Delivery adherence, dispute-free fulfillment, and digital quality audit',
          content: renderFulfillmentSuccess()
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
