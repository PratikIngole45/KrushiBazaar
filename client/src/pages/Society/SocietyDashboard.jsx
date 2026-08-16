import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import SocietyAnalytics from './SocietyAnalytics';
import SocietyMarketIntel from './SocietyMarketIntel';
import SocietyFarmerCRM from './SocietyFarmerCRM';
import SocietyInventoryTracker from './SocietyInventoryTracker';
import SocietyContracts from './SocietyContracts';
import SocietyQCLab from './SocietyQCLab';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import { cropCategories } from '../../data/mockData';
import { QRCodeSVG } from 'qrcode.react';
import './SocietyDashboard.css';
import '../Buyer/Marketplace.css';

export default function SocietyDashboard() {
  const { stage } = useParams();
  const activeTab = stage || 'hub';
  const { user, socket } = useAuth();
  const navigate = useNavigate();
  const [queue, setQueue] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [gradeSubTab, setGradeSubTab] = useState('grading');

  // Modals
  const [inspectModal, setInspectModal] = useState(null);
  const [inspectForm, setInspectForm] = useState({ size: '', color: '', freshness: '', damage: '', impurities: '', remarks: '' });
  
  const [gradeModal, setGradeModal] = useState(null);
  const [gradeForm, setGradeForm] = useState({ qualityGrade: 'A' });

  const [offerModal, setOfferModal] = useState(null);
  const [offerForm, setOfferForm] = useState({ expectedPrice: '' });

  const [packageStoreModal, setPackageStoreModal] = useState(null);
  const [packageStoreForm, setPackageStoreForm] = useState({ packageId: '', batchNumber: '', weight: '', unit: 'Kg', rack: '', shelf: '' });
  
  const [transportSubTab, setTransportSubTab] = useState('assign');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!socket) return;
    
    const handleListingUpdated = (updatedListing) => {
      setQueue(prevQueue => {
        const exists = prevQueue.find(q => q._id === updatedListing._id);
        if (exists) {
          return prevQueue.map(q => q._id === updatedListing._id ? updatedListing : q);
        } else {
          return [updatedListing, ...prevQueue];
        }
      });
    };

    const handleOrderUpdated = (updatedOrder) => {
      setOrders(prevOrders => {
        const exists = prevOrders.find(o => o._id === updatedOrder._id);
        if (exists) {
          return prevOrders.map(o => o._id === updatedOrder._id ? updatedOrder : o);
        } else {
          return [updatedOrder, ...prevOrders];
        }
      });
    };

    socket.on('listing_updated', handleListingUpdated);
    socket.on('new_order', handleOrderUpdated);
    socket.on('order_updated', handleOrderUpdated);

    return () => {
      socket.off('listing_updated', handleListingUpdated);
      socket.off('new_order', handleOrderUpdated);
      socket.off('order_updated', handleOrderUpdated);
    };
  }, [socket]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = user?.token;
      
      const [queueRes, ordersRes] = await Promise.all([
        axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/procurement/queue`, { 
          headers: { Authorization: `Bearer ${token}` } 
        }),
        axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/society`, { 
          headers: { Authorization: `Bearer ${token}` } 
        })
      ]);
      setQueue(queueRes.data);
      setOrders(ordersRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id, action, payload = {}) => {
    try {
      const token = user?.token;
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/${id}/${action}`, 
      payload,
      { headers: { Authorization: `Bearer ${token}` }});
      
      fetchData();
      // Optional: use a toast notification here instead of alert
    } catch (err) {
      alert(`Error performing action: ${err.response?.data?.message || err.message}`);
    }
  };

  const handleOrderAction = async (id, action, payload = {}) => {
    try {
      const token = user?.token;
      if (action === 'payment') {
        await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/${id}/payment`, payload, { headers: { Authorization: `Bearer ${token}` }});
      } else {
        await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/${id}/status`, payload, { headers: { Authorization: `Bearer ${token}` }});
      }
      fetchData();
    } catch (err) {
      alert(`Error updating order: ${err.response?.data?.message || err.message}`);
    }
  };

  const handleStartChat = async (targetUserId, listingId) => {
    try {
      const token = user?.token;
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/chat`, {
        otherUserId: targetUserId,
        listingId: listingId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      navigate(`/society/messages?chatId=${data._id}`, { state: { directChat: true } });
    } catch (error) {
      console.error('Failed to start chat', error);
      alert('Failed to start chat');
    }
  };

  const submitInspect = async (e) => {
    e.preventDefault();
    await handleAction(inspectModal._id, 'inspect', inspectForm);
    setInspectModal(null);
  };

  const submitGrade = async (e) => {
    e.preventDefault();
    await handleAction(gradeModal._id, 'grade', gradeForm);
    setGradeModal(null);
  };

  const [calculatingPrice, setCalculatingPrice] = useState(false);

  const openOfferModal = async (listing) => {
    setCalculatingPrice(true);
    // Show modal immediately with loading state
    setOfferModal({ ...listing, priceBreakdown: null });
    
    try {
      const token = user?.token;
      // Fetch live market price
      // Fetch live market price with location cascading
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/market-prices?crop=${encodeURIComponent(listing.cropName)}&state=${encodeURIComponent(listing.pickupLocation?.state || 'Maharashtra')}&district=${encodeURIComponent(listing.pickupLocation?.district || '')}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      let baseRate = 4000; // Fallback
      let governmentMinPrice = 3800; // Fallback floor
      if (data && data.length > 0) {
        baseRate = data[0].avgPrice || data[0].maxPrice || 4000;
        governmentMinPrice = data[0].minPrice || 3800;
      }

      // Calculate Premium based on Grade
      let gradeMultiplier = 1;
      let gradeText = "No Premium";
      if (listing.qualityGrade === 'Premium') { gradeMultiplier = 1.10; gradeText = "+10% (Premium Grade)"; }
      else if (listing.qualityGrade === 'A') { gradeMultiplier = 1.05; gradeText = "+5% (Grade A)"; }
      else if (listing.qualityGrade === 'B') { gradeMultiplier = 0.95; gradeText = "-5% (Grade B)"; }
      else if (listing.qualityGrade === 'C') { gradeMultiplier = 0.85; gradeText = "-15% (Grade C)"; }

      // Calculate Demand Adjustment (Simulated -2% to +2%)
      const demandPercent = Math.floor(Math.random() * 5) - 2;
      const demandMultiplier = 1 + (demandPercent / 100);
      const demandText = demandPercent >= 0 ? `+${demandPercent}% (High Demand)` : `${demandPercent}% (Low Demand)`;

      // Quality Deduction based on damage/impurities from inspection
      let qualityDeductionAmount = 0;
      let qualityDeductionText = "No Deductions";
      const damage = parseFloat(listing.inspectionDetails?.damage || 0);
      const impurities = parseFloat(listing.inspectionDetails?.impurities || 0);
      const totalIssues = damage + impurities;
      
      if (totalIssues > 5) {
        // Deduct 2% for every 1% issue above 5% threshold
        const penaltyPercent = (totalIssues - 5) * 2;
        qualityDeductionAmount = Math.round(baseRate * (penaltyPercent / 100));
        qualityDeductionText = `-₹${qualityDeductionAmount} (High impurities/damage)`;
      }

      // Final calculation
      let calculatedPrice = Math.round((baseRate * gradeMultiplier * demandMultiplier) - qualityDeductionAmount);
      let justification = `Based on your crop's Grade ${listing.qualityGrade} and our inspection.`;
      
      // Enforce Government MSP / Minimum Price Floor (Do not use Farmer's minimum)
      if (calculatedPrice < governmentMinPrice) {
        calculatedPrice = governmentMinPrice;
        justification = `Your calculated price was lower due to quality deductions, but we boosted the offer to match the Government MSP (Hamibhav) of ₹${governmentMinPrice}/q to protect you.`;
      }
      
      const priceBreakdown = {
        baseRate,
        gradePremium: gradeText,
        demandAdjustment: demandText,
        qualityDeduction: qualityDeductionText,
        finalSuggestedPrice: calculatedPrice,
        justificationText: justification
      };

      setOfferModal({ ...listing, priceBreakdown });
      setOfferForm({ expectedPrice: calculatedPrice, priceBreakdown });

    } catch (err) {
      console.error('Failed to calculate smart price:', err);
      // Fallback
      setOfferModal({ ...listing, priceBreakdown: { finalSuggestedPrice: 4000 } });
      setOfferForm({ expectedPrice: 4000, priceBreakdown: { finalSuggestedPrice: 4000 } });
    } finally {
      setCalculatingPrice(false);
    }
  };

  const submitOffer = async (e) => {
    e.preventDefault();
    await handleAction(offerModal._id, 'send-offer', offerForm);
    setOfferModal(null);
  };

  const submitPackageStore = async (e) => {
    e.preventDefault();
    await handleAction(packageStoreModal._id, 'package-and-store', { 
      packageId: packageStoreForm.packageId,
      batchNumber: packageStoreForm.batchNumber,
      weight: packageStoreForm.weight,
      unit: packageStoreForm.unit,
      warehouseLocation: {
        rack: packageStoreForm.rack,
        shelf: packageStoreForm.shelf
      }
    });
    setPackageStoreModal(null);
  };

  const tabs = [
    { id: 'hub', label: 'Procurement Hub', statuses: ['listed'] },
    { id: 'reception', label: 'Crop Reception', statuses: ['society_requested', 'farmer_delivered'] },
    { id: 'inspect', label: 'Inspection Desk', statuses: ['inspected'] },
    { id: 'grade', label: 'Grading & Smart Pricing', statuses: ['graded', 'price_offered', 'farmer_accepted_price', 'farmer_rejected_price'] },
    { id: 'package', label: '📦 Packaging & Warehouse', statuses: ['farmer_accepted_price', 'in_warehouse'] },
    { id: 'market', label: 'Marketplace Management', statuses: ['published'] },
    { id: 'orders', label: 'Buyer Orders', statuses: [] },
    { id: 'transport', label: 'Transportation', statuses: [] },
    { id: 'payments', label: 'Payments', statuses: [] }
  ];

  const currentListings = queue.filter(q => {
    if (activeTab === 'hub') return q.status === 'listed';
    if (activeTab === 'reception') return ['society_requested'].includes(q.status); // Waiting for farmer
    if (activeTab === 'inspect') return ['farmer_delivered'].includes(q.status); // Needs inspection
    if (activeTab === 'grade') return ['inspected', 'graded', 'price_offered', 'farmer_rejected_price'].includes(q.status); // Needs grading/pricing or waiting for farmer response
    if (activeTab === 'package') return ['farmer_accepted_price', 'in_warehouse'].includes(q.status); // Needs packaging & storing
    if (activeTab === 'market') return ['in_warehouse', 'published'].includes(q.status); // Needs publishing or is live
    return false;
  });

  const getOrderCount = (tabId) => {
    return orders.filter(o => {
      if (tabId === 'orders') return ['placed', 'society_accepted'].includes(o.status);
      if (tabId === 'transport') return ['society_accepted', 'transport_assigned', 'in_transit'].includes(o.status);
      if (tabId === 'payments') return ['delivered', 'buyer_paid_society', 'completed'].includes(o.status);
      return false;
    }).length;
  };

  const renderListingRow = (listing) => (
    <div key={listing._id} className="listing-row card">
      <div className="listing-row-icon">🌱</div>
      
      <div className="listing-row-info">
        <h4>{listing.cropName}</h4>
        <p><span style={{background: 'var(--green-50)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem'}}>👨‍🌾 Farmer</span> {listing.farmerId?.fullName}</p>
      </div>

      <div className="listing-row-price">
        {listing.expectedPrice ? (
          <>
            <span className="price-tag">₹{listing.expectedPrice.toLocaleString('en-IN')}</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>/{listing.unit}</span>
          </>
        ) : (
          <span className="price-tag" style={{ color: 'var(--text-secondary)' }}>--</span>
        )}
      </div>

      <div className="listing-row-stats">
        <span>📦 {listing.quantity} {listing.unit}</span>
        {listing.qualityGrade && <span>⭐ Grade {listing.qualityGrade}</span>}
      </div>
      
      <div className="listing-row-status">
        <span className="listing-badge badge-status" style={{ fontSize: '0.7rem' }}>{listing.status.replace(/_/g, ' ')}</span>
      </div>
      
      <div className="listing-row-actions">
        <button 
          className="btn btn-outline btn-sm" 
          style={{ borderColor: 'var(--primary)', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '6px', borderRadius: '20px', padding: '6px 14px' }}
          onClick={() => handleStartChat(listing.userId._id || listing.userId, listing._id)}
        >
          💬 Chat
        </button>
        {listing.status === 'listed' && (
          <button className="btn btn-primary btn-sm" onClick={() => handleAction(listing._id, 'society-request')}>Procure</button>
        )}
        {listing.status === 'society_requested' && (
          <span className="status-waiting" style={{ fontSize: '0.8rem' }}>⏳ Waiting Delivery</span>
        )}
        {listing.status === 'farmer_delivered' && (
          <button className="btn btn-primary btn-sm" onClick={() => setInspectModal(listing)}>Inspect</button>
        )}
        {listing.status === 'inspected' && (
          <button className="btn btn-primary btn-sm" onClick={() => setGradeModal(listing)}>Grade</button>
        )}
        {(listing.status === 'graded' || listing.status === 'farmer_rejected_price') && (
          <button className="btn btn-primary btn-sm" onClick={() => openOfferModal(listing)}>Smart Price</button>
        )}
        {listing.status === 'price_offered' && (
          <span className="status-waiting" style={{ fontSize: '0.8rem' }}>⏳ Waiting Accept</span>
        )}
        {listing.status === 'farmer_rejected_price' && (
          <span className="status-rejected" style={{ fontSize: '0.8rem', marginRight: '10px' }}>❌ Rejected</span>
        )}
        {listing.status === 'farmer_accepted_price' && activeTab === 'package' && (
          <button className="btn btn-primary btn-sm" onClick={() => setPackageStoreModal(listing)}>Package & Store</button>
        )}
        {listing.status === 'in_warehouse' && activeTab === 'market' && (
          <button className="btn btn-primary btn-sm" onClick={() => handleAction(listing._id, 'publish')}>Publish</button>
        )}
        {listing.status === 'in_warehouse' && activeTab === 'package' && (
          <span className="status-success" style={{ fontSize: '0.8rem' }}>✅ Stored ({listing.warehouseLocation?.rack}-{listing.warehouseLocation?.shelf})</span>
        )}
        {listing.status === 'published' && (
          <span className="status-success" style={{ fontSize: '0.8rem' }}>✅ Live</span>
        )}
      </div>
    </div>
  );

  const renderOrderRow = (order) => (
    <div key={order._id} className="listing-row card">
      <div className="listing-row-icon">🛒</div>
      
      <div className="listing-row-info">
        <h4>Order: {order.cropListingId?.cropName}</h4>
        <p>🏢 Buyer: {order.buyerId?.fullName}</p>
      </div>

      <div className="listing-row-price">
        <span className="price-tag">₹{order.totalPrice.toLocaleString('en-IN')}</span>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}> Total</span>
      </div>

      <div className="listing-row-stats">
        <span>📦 {order.quantity} {order.unit}</span>
      </div>
      
      <div className="listing-row-status">
        <span className="listing-badge badge-status" style={{ fontSize: '0.7rem' }}>{order.status.replace(/_/g, ' ')}</span>
      </div>
      
      <div className="listing-row-actions">
        <button 
          className="btn btn-outline btn-sm" 
          style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
          onClick={() => handleStartChat(order.buyerId?._id || order.buyerId, order.cropListingId?._id || order.cropListingId)}
        >
          💬 Chat
        </button>
        {order.status === 'placed' && (
          <>
            <button className="btn btn-primary btn-sm" onClick={() => handleOrderAction(order._id, 'status', { status: 'society_accepted' })}>Accept</button>
            <button className="btn btn-outline btn-sm" style={{ borderColor: '#ef4444', color: '#ef4444' }} onClick={() => handleOrderAction(order._id, 'status', { status: 'rejected' })}>Reject</button>
          </>
        )}
        {order.status === 'society_accepted' && activeTab === 'transport' && (
          <button className="btn btn-primary btn-sm" onClick={() => {
            const partner = prompt('Enter Transport Partner Name:');
            if (partner) handleOrderAction(order._id, 'status', { status: 'transport_assigned', transportationDetails: { partnerName: partner } });
          }}>Assign Transport</button>
        )}
        {order.status === 'transport_assigned' && activeTab === 'transport' && (
          <button className="btn btn-primary btn-sm" onClick={() => handleOrderAction(order._id, 'status', { status: 'in_transit' })}>Dispatch</button>
        )}
        {order.status === 'in_transit' && activeTab === 'transport' && (
          <button className="btn btn-primary btn-sm" onClick={() => handleOrderAction(order._id, 'status', { status: 'delivered' })}>Mark Delivered</button>
        )}
        {order.status === 'delivered' && activeTab === 'payments' && (
          <button className="btn btn-primary btn-sm" onClick={() => handleOrderAction(order._id, 'payment', { paymentType: 'buyerToSociety' })}>Confirm Payment</button>
        )}
        {order.status === 'buyer_paid_society' && activeTab === 'payments' && (
          <button className="btn btn-primary btn-sm" onClick={() => handleOrderAction(order._id, 'payment', { paymentType: 'societyToFarmer' })}>Settle Farmer</button>
        )}
        {order.status === 'completed' && activeTab === 'payments' && (
          <div className="status-text status-success">✅ Transaction Settled</div>
        )}
      </div>
    </div>
  );

  const tabConfig = {
    overview: { icon: '📈', title: 'Business Overview', subtitle: 'Key metrics and workflow analytics for your society.' },
    analytics: { icon: '📊', title: 'Society Analytics', subtitle: 'Detailed financial and operational insights.' },
    market_intel: { icon: '📉', title: 'Market Intelligence', subtitle: 'Live pricing trends and industry demand forecasting.' },
    map: { icon: '📍', title: 'Crop Map', subtitle: 'Geographic visualization of local crop arrivals.' },
    hub: { icon: '📥', title: 'Procurement Hub', subtitle: 'Review and accept new crop listings from farmers.', empty: 'No new crop listings available for procurement.' },
    reception: { icon: '🚚', title: 'Crop Reception', subtitle: 'Manage crops that farmers are delivering to the society.', empty: 'No crops are currently awaiting delivery from farmers.' },
    inspect: { icon: '🔍', title: 'Inspection Desk', subtitle: 'Inspect delivered crops and record quality metrics.', empty: 'No crops are currently waiting for inspection.' },
    grade: { icon: '⭐', title: 'Grading & Pricing', subtitle: 'Assign quality grades and generate smart pricing offers.', empty: 'No crops need grading or pricing at the moment.' },
    package: { icon: '📦', title: 'Packaging & Warehouse', subtitle: 'Package crops, generate QR codes, and assign warehouse storage locations.', empty: 'No crops are currently waiting to be packaged and stored.' },
    market: { icon: '🌐', title: 'Marketplace Management', subtitle: 'Publish stored crops to the public KrushiBazaar marketplace.', empty: 'No crops are available in the warehouse to publish.' },
    orders: { icon: '🛒', title: 'Buyer Orders', subtitle: 'Manage incoming bulk orders from buyers and industries.', empty: 'No active buyer orders at the moment.' },
    transport: { icon: '🚛', title: 'Transportation', subtitle: 'Assign transport partners and dispatch accepted orders.', empty: 'No orders are currently pending transportation.' },
    payments: { icon: '💳', title: 'Payments', subtitle: 'Confirm buyer payments and settle accounts with farmers.', empty: 'No pending payments to process.' }
  };

  const currentTabInfo = tabConfig[activeTab] || { icon: '🏢', title: 'Society Dashboard', subtitle: 'Manage your complete B2B agricultural pipeline.', empty: 'No crops currently at this stage.' };

  const overviewStats = {
    activeProcurements: queue.filter(q => !['completed', 'rejected'].includes(q.status)).length,
    pendingInspections: queue.filter(q => q.status === 'farmer_delivered').length,
    pendingGrading: queue.filter(q => q.status === 'inspected').length,
    pendingOrders: orders.filter(o => o.status === 'placed').length,
    pendingTransport: orders.filter(o => o.status === 'society_accepted').length,
    completedTransactions: orders.filter(o => o.status === 'completed').length,
    totalRevenue: orders.filter(o => o.status === 'completed').reduce((sum, o) => sum + (o.totalPrice || 0), 0)
  };

  const pipelineStats = {
    inbound: queue.filter(q => ['listed', 'society_requested', 'farmer_delivered'].includes(q.status)).length,
    processing: queue.filter(q => ['inspected', 'graded', 'price_offered', 'farmer_rejected_price'].includes(q.status)).length,
    warehouse: queue.filter(q => ['farmer_accepted_price', 'in_warehouse', 'published'].includes(q.status)).length,
    outboundPending: orders.filter(o => ['placed', 'society_accepted'].includes(o.status)).length,
    outboundTransit: orders.filter(o => ['transport_assigned', 'in_transit'].includes(o.status)).length,
    outboundDelivered: orders.filter(o => ['delivered', 'buyer_paid_society'].includes(o.status)).length
  };

  const cashFlowStats = {
    receivables: orders.filter(o => ['placed', 'society_accepted', 'transport_assigned', 'in_transit', 'delivered'].includes(o.status)).reduce((sum, o) => sum + (o.totalPrice || 0), 0),
    payables: orders.filter(o => ['buyer_paid_society'].includes(o.status)).reduce((sum, o) => sum + (o.totalPrice || 0), 0)
  };

  return (
    <div className="society-dashboard">
      <div className="dashboard-header">
        <h1>
          <span className="header-icon">{currentTabInfo.icon}</span>{' '}
          <span className="header-text">{currentTabInfo.title}</span>
        </h1>
        <p>{currentTabInfo.subtitle}</p>
      </div>

      <div className="dashboard-content">
        {loading ? (
          <div className="empty-state">
            <p>Loading your supply chain data...</p>
          </div>
        ) : activeTab === 'overview' ? (
          <div className="overview-container animate-fade-in-up">
            <div className="metrics-grid">
              <div className="metric-card card-glass animate-fade-in-up stagger-1">
                <div className="metric-icon">🔄</div>
                <div className="metric-info">
                  <h3>Active Procurements</h3>
                  <p className="metric-value">{overviewStats.activeProcurements}</p>
                </div>
              </div>
              <div className="metric-card card-glass animate-fade-in-up stagger-2">
                <div className="metric-icon">🛒</div>
                <div className="metric-info">
                  <h3>Pending Orders</h3>
                  <p className="metric-value">{overviewStats.pendingOrders}</p>
                </div>
              </div>
              <div className="metric-card card-glass animate-fade-in-up stagger-3" style={{ borderLeft: '4px solid var(--info)' }}>
                <div className="metric-icon">📈</div>
                <div className="metric-info">
                  <h3>Receivables</h3>
                  <p className="metric-value">₹{cashFlowStats.receivables.toLocaleString('en-IN')}</p>
                </div>
              </div>
              <div className="metric-card card-glass animate-fade-in-up stagger-4" style={{ borderLeft: '4px solid var(--error)' }}>
                <div className="metric-icon">💸</div>
                <div className="metric-info">
                  <h3>Payables</h3>
                  <p className="metric-value">₹{cashFlowStats.payables.toLocaleString('en-IN')}</p>
                </div>
              </div>
            </div>

            <div className="dashboard-split-layout animate-fade-in-up stagger-2">
              <div className="pipeline-section">
                <h2 className="section-title">Inbound Pipeline</h2>
                <div className="pipeline-track card-glass">
                  <div className="pipeline-stage">
                    <div className="stage-icon">📥</div>
                    <div className="stage-details">
                      <h4>Arrivals</h4>
                      <span className="stage-count">{pipelineStats.inbound} Crops</span>
                    </div>
                  </div>
                  <div className="pipeline-connector"></div>
                  <div className="pipeline-stage">
                    <div className="stage-icon">🔍</div>
                    <div className="stage-details">
                      <h4>Processing</h4>
                      <span className="stage-count">{pipelineStats.processing} Crops</span>
                    </div>
                  </div>
                  <div className="pipeline-connector"></div>
                  <div className="pipeline-stage">
                    <div className="stage-icon">🏭</div>
                    <div className="stage-details">
                      <h4>Warehouse</h4>
                      <span className="stage-count">{pipelineStats.warehouse} Crops</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pipeline-section">
                <h2 className="section-title">Outbound Orders</h2>
                <div className="pipeline-track card-glass">
                  <div className="pipeline-stage">
                    <div className="stage-icon">🛒</div>
                    <div className="stage-details">
                      <h4>Pending</h4>
                      <span className="stage-count">{pipelineStats.outboundPending} Orders</span>
                    </div>
                  </div>
                  <div className="pipeline-connector"></div>
                  <div className="pipeline-stage">
                    <div className="stage-icon">🚛</div>
                    <div className="stage-details">
                      <h4>In Transit</h4>
                      <span className="stage-count">{pipelineStats.outboundTransit} Orders</span>
                    </div>
                  </div>
                  <div className="pipeline-connector"></div>
                  <div className="pipeline-stage">
                    <div className="stage-icon">✅</div>
                    <div className="stage-details">
                      <h4>Delivered</h4>
                      <span className="stage-count">{pipelineStats.outboundDelivered} Orders</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <h2 className="section-title" style={{ textAlign: 'left', marginTop: '2rem', fontSize: '1.5rem' }}>Action Required</h2>
            <div className="action-board">
              {overviewStats.pendingInspections > 0 && (
                <div className="action-card card-glass">
                  <div className="action-icon">🔍</div>
                  <div className="action-content">
                    <h4>{overviewStats.pendingInspections} crops waiting for inspection</h4>
                    <p>Farmers have delivered crops to the reception area.</p>
                  </div>
                  <button onClick={() => navigate('/society/dashboard/inspect')} className="btn btn-primary btn-sm">Inspect Now</button>
                </div>
              )}
              
              {overviewStats.pendingGrading > 0 && (
                <div className="action-card card-glass">
                  <div className="action-icon">⭐</div>
                  <div className="action-content">
                    <h4>{overviewStats.pendingGrading} crops need grading</h4>
                    <p>Inspected crops are awaiting quality grades and pricing.</p>
                  </div>
                  <button onClick={() => navigate('/society/dashboard/grade')} className="btn btn-primary btn-sm">Grade Crops</button>
                </div>
              )}

              {overviewStats.pendingOrders > 0 && (
                <div className="action-card card-glass">
                  <div className="action-icon">🛒</div>
                  <div className="action-content">
                    <h4>{overviewStats.pendingOrders} new buyer orders</h4>
                    <p>Buyers have requested bulk orders from your warehouse.</p>
                  </div>
                  <button onClick={() => navigate('/society/dashboard/orders')} className="btn btn-primary btn-sm">Review Orders</button>
                </div>
              )}

              {overviewStats.pendingTransport > 0 && (
                <div className="action-card card-glass">
                  <div className="action-icon">🚛</div>
                  <div className="action-content">
                    <h4>{overviewStats.pendingTransport} orders waiting for transport</h4>
                    <p>Accepted orders need to be assigned to transport partners.</p>
                  </div>
                  <button onClick={() => navigate('/society/dashboard/transport')} className="btn btn-primary btn-sm">Assign Transport</button>
                </div>
              )}

              {(overviewStats.pendingInspections === 0 && overviewStats.pendingGrading === 0 && overviewStats.pendingOrders === 0 && overviewStats.pendingTransport === 0) && (
                <div className="empty-state" style={{ padding: '3rem 1rem' }}>
                  <p style={{ fontSize: '1.1rem' }}>No immediate actions required. Your pipeline is running smoothly! 🎉</p>
                </div>
              )}
            </div>
          </div>
        ) : activeTab === 'analytics' ? (
          <SocietyAnalytics />
        ) : activeTab === 'market_intel' ? (
          <SocietyMarketIntel />
        ) : activeTab === 'crm' ? (
          <SocietyFarmerCRM />
        ) : activeTab === 'inventory-tracker' ? (
          <SocietyInventoryTracker />
        ) : activeTab === 'contracts' ? (
          <SocietyContracts />
        ) : activeTab === 'qc-lab' ? (
          <SocietyQCLab />
        ) : (
          <>
            {/* Pre-Marketplace Workflow */}
            {!['orders', 'transport', 'payments'].includes(activeTab) && (
              currentListings.length === 0 ? (
                <div className="empty-state">
                  <p>{currentTabInfo.empty}</p>
                </div>
              ) : activeTab === 'hub' ? (
                  <div className="crop-cards-grid">
                    {currentListings.map((listing) => (
                      <Link to={`/society/crop/${listing._id}`} key={listing._id} className="crop-card card" style={{ textDecoration: 'none', color: 'inherit' }}>
                        <div className="crop-card-image">
                          <div className="crop-card-img-placeholder">
                            {cropCategories.find(c => listing.cropCategory.toLowerCase().includes(c.name.toLowerCase().split(' ')[0]))?.icon || '🌱'}
                          </div>
                          {listing.isOrganic && <span className="organic-badge">🌿 Organic</span>}
                          {listing.qualityGrade && <span className="quality-badge">{listing.qualityGrade}</span>}
                        </div>
                        <div className="crop-card-body">
                          <div className="crop-card-header">
                            <h3 className="crop-card-title">{listing.cropName}</h3>
                            <span className="crop-card-variety">{listing.cropVariety}</span>
                          </div>
                          <div className="crop-card-location">
                            📍 {listing.pickupLocation?.district}, {listing.pickupLocation?.state?.substring(0, 3).toUpperCase()}
                          </div>
                          <div className="crop-card-price">
                            <span className="price-tag">₹{listing.expectedPrice?.toLocaleString('en-IN')}</span>
                            <span className="price-unit">/{listing.unit}</span>
                          </div>
                          <div className="crop-card-meta">
                            <span>📦 {listing.quantity} {listing.unit}</span>
                            <span>🕐 {new Date(listing.createdAt).toLocaleDateString()}</span>
                          </div>
                          <div className="crop-card-farmer">
                            <div className="avatar-placeholder" style={{ width: '28px', height: '28px', fontSize: '0.7rem', background: '#e8f5e9', color: '#2e7d32' }}>
                              {listing.farmerId?.fullName?.[0] || 'F'}
                            </div>
                            <span className="farmer-name">{listing.farmerId?.fullName || 'Farmer'}</span>
                            {listing.farmerId?.isVerified && <span className="verified-tick">✓</span>}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <>
                    {activeTab === 'grade' ? (
                      <div>
                        <div className="tabs" style={{ marginBottom: '20px' }}>
                          <button
                            className={`tab ${gradeSubTab === 'grading' ? 'active' : ''}`}
                            onClick={() => setGradeSubTab('grading')}
                          >
                            🔍 Needs Grading ({currentListings.filter(l => l.status === 'inspected').length})
                          </button>
                          <button
                            className={`tab ${gradeSubTab === 'pricing' ? 'active' : ''}`}
                            onClick={() => setGradeSubTab('pricing')}
                          >
                            💰 Needs Pricing ({currentListings.filter(l => l.status === 'graded').length})
                          </button>
                          <button
                            className={`tab ${gradeSubTab === 'waiting' ? 'active' : ''}`}
                            onClick={() => setGradeSubTab('waiting')}
                          >
                            ⏳ Waiting Status ({currentListings.filter(l => ['price_offered', 'farmer_rejected_price', 'farmer_accepted_price'].includes(l.status)).length})
                          </button>
                        </div>
                        
                        <div className="listings-list">
                          {gradeSubTab === 'grading' && (
                            currentListings.filter(l => l.status === 'inspected').length > 0 ? (
                              currentListings.filter(l => l.status === 'inspected').map(renderListingRow)
                            ) : (
                              <div style={{ textAlign: 'center', padding: '40px', color: '#666', background: '#fff', borderRadius: '12px', border: '1px solid #eee' }}>
                                <span style={{ fontSize: '2rem' }}>🔍</span>
                                <p style={{ marginTop: '10px' }}>No crops waiting for grading.</p>
                              </div>
                            )
                          )}
                          {gradeSubTab === 'pricing' && (
                            currentListings.filter(l => l.status === 'graded').length > 0 ? (
                              currentListings.filter(l => l.status === 'graded').map(renderListingRow)
                            ) : (
                              <div style={{ textAlign: 'center', padding: '40px', color: '#666', background: '#fff', borderRadius: '12px', border: '1px solid #eee' }}>
                                <span style={{ fontSize: '2rem' }}>💰</span>
                                <p style={{ marginTop: '10px' }}>No crops waiting for pricing.</p>
                              </div>
                            )
                          )}
                          {gradeSubTab === 'waiting' && (
                            currentListings.filter(l => ['price_offered', 'farmer_rejected_price', 'farmer_accepted_price'].includes(l.status)).length > 0 ? (
                              currentListings.filter(l => ['price_offered', 'farmer_rejected_price', 'farmer_accepted_price'].includes(l.status)).map(renderListingRow)
                            ) : (
                              <div style={{ textAlign: 'center', padding: '40px', color: '#666', background: '#fff', borderRadius: '12px', border: '1px solid #eee' }}>
                                <span style={{ fontSize: '2rem' }}>⏳</span>
                                <p style={{ marginTop: '10px' }}>No crops waiting for farmer response.</p>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="listings-list">
                        {currentListings.map(renderListingRow)}
                      </div>
                    )}
                  </>
              )
            )}

            {/* Post-Marketplace Logistics Views */}
            {['orders', 'transport', 'payments'].includes(activeTab) && (
              orders.filter(o => {
                if (activeTab === 'orders') return ['placed', 'society_accepted'].includes(o.status);
                if (activeTab === 'transport') return ['society_accepted', 'transport_assigned', 'in_transit'].includes(o.status);
                if (activeTab === 'payments') return ['delivered', 'buyer_paid_society', 'completed'].includes(o.status);
                return false;
              }).length === 0 ? (
                <div className="empty-state">
                  <p>{currentTabInfo.empty}</p>
                </div>
              ) : (
                <>
                  {activeTab === 'transport' ? (
                    <div>
                      <div className="tabs" style={{ marginBottom: '20px' }}>
                        <button
                          className={`tab ${transportSubTab === 'assign' ? 'active' : ''}`}
                          onClick={() => setTransportSubTab('assign')}
                        >
                          🚚 Assign Partner ({orders.filter(o => o.status === 'society_accepted').length})
                        </button>
                        <button
                          className={`tab ${transportSubTab === 'dispatch' ? 'active' : ''}`}
                          onClick={() => setTransportSubTab('dispatch')}
                        >
                          📦 Dispatch ({orders.filter(o => o.status === 'transport_assigned').length})
                        </button>
                        <button
                          className={`tab ${transportSubTab === 'delivered' ? 'active' : ''}`}
                          onClick={() => setTransportSubTab('delivered')}
                        >
                          ✅ Mark Delivered ({orders.filter(o => o.status === 'in_transit').length})
                        </button>
                      </div>
                      
                      <div className="listings-list">
                        {transportSubTab === 'assign' && (
                          orders.filter(o => o.status === 'society_accepted').length > 0 ? (
                            orders.filter(o => o.status === 'society_accepted').map(renderOrderRow)
                          ) : (
                            <div style={{ textAlign: 'center', padding: '40px', color: '#666', background: '#fff', borderRadius: '12px', border: '1px solid #eee' }}>
                              <span style={{ fontSize: '2rem' }}>🚚</span>
                              <p style={{ marginTop: '10px' }}>No orders waiting for transport assignment.</p>
                            </div>
                          )
                        )}
                        {transportSubTab === 'dispatch' && (
                          orders.filter(o => o.status === 'transport_assigned').length > 0 ? (
                            orders.filter(o => o.status === 'transport_assigned').map(renderOrderRow)
                          ) : (
                            <div style={{ textAlign: 'center', padding: '40px', color: '#666', background: '#fff', borderRadius: '12px', border: '1px solid #eee' }}>
                              <span style={{ fontSize: '2rem' }}>📦</span>
                              <p style={{ marginTop: '10px' }}>No orders waiting to be dispatched.</p>
                            </div>
                          )
                        )}
                        {transportSubTab === 'delivered' && (
                          orders.filter(o => o.status === 'in_transit').length > 0 ? (
                            orders.filter(o => o.status === 'in_transit').map(renderOrderRow)
                          ) : (
                            <div style={{ textAlign: 'center', padding: '40px', color: '#666', background: '#fff', borderRadius: '12px', border: '1px solid #eee' }}>
                              <span style={{ fontSize: '2rem' }}>✅</span>
                              <p style={{ marginTop: '10px' }}>No orders currently in transit.</p>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="listings-list">
                      {orders.filter(o => {
                        if (activeTab === 'orders') return ['placed', 'society_accepted'].includes(o.status);
                        if (activeTab === 'payments') return ['delivered', 'buyer_paid_society', 'completed'].includes(o.status);
                        return false;
                      }).map(renderOrderRow)}
                    </div>
                  )}
                </>
              )
            )}
          </>
        )}
      </div>

      {/* Modals */}
      
      {/* Inspect Modal */}
      {inspectModal && (
        <div className="society-modal-overlay" onClick={() => setInspectModal(null)}>
          <div className="society-modal-content" onClick={e => e.stopPropagation()}>
            <h2>Inspect Crop: {inspectModal.cropName}</h2>
            <form onSubmit={submitInspect} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input placeholder="Size (e.g. Medium)" required value={inspectForm.size} onChange={e => setInspectForm({...inspectForm, size: e.target.value})} className="form-control" />
              <input placeholder="Color" required value={inspectForm.color} onChange={e => setInspectForm({...inspectForm, color: e.target.value})} className="form-control" />
              <input placeholder="Freshness (e.g. High)" required value={inspectForm.freshness} onChange={e => setInspectForm({...inspectForm, freshness: e.target.value})} className="form-control" />
              <input placeholder="Damage %" type="number" required value={inspectForm.damage} onChange={e => setInspectForm({...inspectForm, damage: e.target.value})} className="form-control" />
              <input placeholder="Impurities %" type="number" required value={inspectForm.impurities} onChange={e => setInspectForm({...inspectForm, impurities: e.target.value})} className="form-control" />
              <textarea placeholder="Remarks / Observations" value={inspectForm.remarks} onChange={e => setInspectForm({...inspectForm, remarks: e.target.value})} className="form-control" rows="2"></textarea>
              <div className="modal-actions" style={{ marginTop: '5px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setInspectModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Complete Inspection</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grade Modal */}
      {gradeModal && (
        <div className="society-modal-overlay" onClick={() => setGradeModal(null)}>
          <div className="society-modal-content" onClick={e => e.stopPropagation()}>
            <h2>Manual Grading</h2>
            <form onSubmit={submitGrade} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <label style={{ fontWeight: '600', color: '#334155' }}>Assign Quality Grade</label>
              <select value={gradeForm.qualityGrade} onChange={e => setGradeForm({...gradeForm, qualityGrade: e.target.value})} className="form-control" required>
                <option value="Premium">Premium</option>
                <option value="A">Grade A</option>
                <option value="B">Grade B</option>
                <option value="C">Grade C</option>
                <option value="Rejected">Rejected</option>
              </select>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setGradeModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Set Grade</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Smart Price & Offer Modal */}
      {offerModal && (
        <div className="society-modal-overlay" onClick={() => setOfferModal(null)}>
          <div className="society-modal-content" onClick={e => e.stopPropagation()}>
            <h2>Smart Fair Price Recommendation</h2>
            
            {calculatingPrice || !offerModal.priceBreakdown ? (
              <div style={{ textAlign: 'center', padding: '2rem' }}>
                <p>🤖 Calculating AI-driven fair price based on live market data...</p>
              </div>
            ) : (
              <>
                <div className="price-insight">
                  <h4>AI Price Calculation Breakdown</h4>
                  <ul>
                    <li>Assigned Grade: {offerModal.qualityGrade} ({offerModal.priceBreakdown.gradePremium})</li>
                    <li>Live Market Rate / MSP: ₹{offerModal.priceBreakdown.baseRate}/q</li>
                    <li>Market Trend: {offerModal.priceBreakdown.demandAdjustment}</li>
                    {offerModal.priceBreakdown.qualityDeduction !== "No Deductions" && (
                      <li style={{ color: 'var(--error)' }}>Processing Deductions: {offerModal.priceBreakdown.qualityDeduction}</li>
                    )}
                  </ul>
                  <h3>Suggested Offer: ₹{offerModal.priceBreakdown.finalSuggestedPrice} / {offerModal.unit}</h3>
                </div>

                <form onSubmit={submitOffer} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <label style={{ fontWeight: '600', color: '#334155' }}>Final Procurement Offer (₹)</label>
                  <input placeholder="Enter price to offer farmer" type="number" required value={offerForm.expectedPrice} onChange={e => setOfferForm({...offerForm, expectedPrice: e.target.value})} className="form-control" />
                  <div className="modal-actions">
                    <button type="button" className="btn btn-outline" onClick={() => setOfferModal(null)}>Cancel</button>
                    <button type="submit" className="btn btn-primary">Send Offer to Farmer</button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Package and Store Modal */}
      {packageStoreModal && (
        <div className="society-modal-overlay" onClick={() => setPackageStoreModal(null)}>
          <div className="society-modal-content" onClick={e => e.stopPropagation()}>
            <h2>📦 Packaging & Warehouse</h2>
            <form onSubmit={submitPackageStore} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'flex', gap: '15px' }}>
                <input placeholder="Package ID (e.g. PKG-123)" required value={packageStoreForm.packageId} onChange={e => setPackageStoreForm({...packageStoreForm, packageId: e.target.value})} className="form-control" style={{ flex: 1 }} />
                <input placeholder="Batch Number" required value={packageStoreForm.batchNumber} onChange={e => setPackageStoreForm({...packageStoreForm, batchNumber: e.target.value})} className="form-control" style={{ flex: 1 }} />
              </div>
              <div style={{ display: 'flex', gap: '15px' }}>
                <input placeholder="Total Weight" type="number" required value={packageStoreForm.weight} onChange={e => setPackageStoreForm({...packageStoreForm, weight: e.target.value})} className="form-control" style={{ flex: 1 }} />
                <select value={packageStoreForm.unit} onChange={e => setPackageStoreForm({...packageStoreForm, unit: e.target.value})} className="form-control" style={{ flex: 1 }}>
                  <option value="Kg">Kg</option>
                  <option value="Quintal">Quintal</option>
                  <option value="Ton">Ton</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '15px' }}>
                <input placeholder="Rack Number" required value={packageStoreForm.rack} onChange={e => setPackageStoreForm({...packageStoreForm, rack: e.target.value})} className="form-control" style={{ flex: 1 }} />
                <input placeholder="Shelf Number" required value={packageStoreForm.shelf} onChange={e => setPackageStoreForm({...packageStoreForm, shelf: e.target.value})} className="form-control" style={{ flex: 1 }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setPackageStoreModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Package & Store</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
