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
import ThreePartyPaymentTracker from '../../components/common/ThreePartyPaymentTracker';
import SocietyStatDetailModal from '../../components/society/SocietyStatDetailModal';

export default function SocietyDashboard() {
  const { stage } = useParams();
  const activeTab = stage || 'hub';
  const { user, socket } = useAuth();
  const navigate = useNavigate();
  const setActiveTab = (tab) => navigate(`/society/dashboard/${tab}`);
  const [activeStatModal, setActiveStatModal] = useState(null);
  const [queue, setQueue] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [gradeSubTab, setGradeSubTab] = useState('grading');

  // Modals
  const [inspectModal, setInspectModal] = useState(null);
  const [inspectForm, setInspectForm] = useState({
    inspectionId: '', procurementId: '', inspectorName: '', inspectionDate: '', inspectionLocation: '',
    receivedQty: '', acceptedQty: '', rejectedQty: '',
    moisture: '', impurities: '', physicalDamage: '', pestDamage: '', condition: 'Good', remarks: '',
    cropSpecificParams: {}
  });

  const [gradeAndPriceModal, setGradeAndPriceModal] = useState(null);
  const [gradeAndPriceForm, setGradeAndPriceForm] = useState({ qualityGrade: 'A', expectedPrice: 4000, priceBreakdown: null });
  const [calculatingPrice, setCalculatingPrice] = useState(false);
  const [showFullInspection, setShowFullInspection] = useState(false);

  const [packageStoreModal, setPackageStoreModal] = useState(null);
  const [packageStoreForm, setPackageStoreForm] = useState({ packageId: '', batchNumber: '', weight: '', unit: 'Kg', rack: '', shelf: '', address: '' });

  const [printLabelModal, setPrintLabelModal] = useState(null);
  const [viewOrderModal, setViewOrderModal] = useState(null);
  const [paymentModal, setPaymentModal] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleListingUpdated = (updatedListing) => {
      setQueue(prevQueue => {
        const exists = prevQueue.find(q => q._id === updatedListing._id);
        if (exists) {
          const merged = {
            ...exists,
            ...updatedListing,
            farmerId: (updatedListing.farmerId && typeof updatedListing.farmerId === 'object' && updatedListing.farmerId.fullName)
              ? updatedListing.farmerId
              : exists.farmerId,
            userId: (updatedListing.userId && typeof updatedListing.userId === 'object' && updatedListing.userId.krushiId)
              ? updatedListing.userId
              : exists.userId,
            societyId: (updatedListing.societyId && typeof updatedListing.societyId === 'object')
              ? updatedListing.societyId
              : exists.societyId,
          };
          return prevQueue.map(q => q._id === updatedListing._id ? merged : q);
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
        { headers: { Authorization: `Bearer ${token}` } });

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
        await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/${id}/payment`, payload, { headers: { Authorization: `Bearer ${token}` } });
      } else {
        await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/${id}/status`, payload, { headers: { Authorization: `Bearer ${token}` } });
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

  const getCropSpecificParams = (cropCategory) => {
    switch (cropCategory?.toLowerCase()) {
      case 'oilseeds': return { oilContent: '' };
      case 'cereals': return { grainSize: '', brokenGrains: '' };
      case 'pulses': return { splitGrains: '' };
      case 'vegetables': return { size: '', freshness: '', ripeness: '' };
      case 'fruits': return { size: '', sweetnessBrix: '', ripeness: '' };
      case 'fiber': return { stapleLength: '', fiberStrength: '' };
      case 'spices': return { essentialOilContent: '', colorIntensity: '' };
      default: return {};
    }
  };

  const openInspectModal = (listing) => {
    setInspectModal(listing);
    setInspectForm({
      inspectionId: 'INS-' + Math.floor(100000 + Math.random() * 900000),
      procurementId: 'PROC-' + Math.floor(100000 + Math.random() * 900000),
      inspectorName: '',
      inspectionDate: new Date().toISOString().split('T')[0],
      inspectionLocation: user?.businessAddress || '',
      receivedQty: listing.quantity || '',
      acceptedQty: '',
      rejectedQty: '',
      moisture: '', impurities: '', physicalDamage: '', pestDamage: '', condition: '', remarks: '',
      cropSpecificParams: getCropSpecificParams(listing.cropCategory)
    });
  };

  const openGradeAndPriceModal = async (listing) => {
    setGradeAndPriceModal(listing);
    setCalculatingPrice(true);

    // Auto-calculate recommended grade based on inspection details
    let recommendedGrade = 'A'; // Default
    if (listing.inspectionDetails) {
      const physicalDamage = parseFloat(listing.inspectionDetails.physicalDamage || 0);
      const pestDamage = parseFloat(listing.inspectionDetails.pestDamage || 0);
      const impurities = parseFloat(listing.inspectionDetails.impurities || 0);
      const moisture = parseFloat(listing.inspectionDetails.moisture || 0);
      const condition = listing.inspectionDetails.condition || 'Good';

      const totalIssues = physicalDamage + pestDamage + impurities;

      if (totalIssues === 0 && condition === 'Good' && moisture <= 12) recommendedGrade = 'Premium';
      else if (totalIssues <= 5 && (condition === 'Good' || condition === 'Average')) recommendedGrade = 'A';
      else if (totalIssues <= 15) recommendedGrade = 'B';
      else if (totalIssues <= 30) recommendedGrade = 'C';
      else recommendedGrade = 'Rejected';
    }

    setGradeAndPriceForm({ qualityGrade: recommendedGrade, expectedPrice: 4000, priceBreakdown: null });
    await calculatePriceForGrade(listing, recommendedGrade);
  };

  const calculatePriceForGrade = async (listing, gradeToUse) => {
    setCalculatingPrice(true);
    try {
      const token = user?.token;
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/market-prices?crop=${encodeURIComponent(listing.cropName)}&state=${encodeURIComponent(listing.pickupLocation?.state || 'Maharashtra')}&district=${encodeURIComponent(listing.pickupLocation?.district || '')}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Baseline defaults directly from the farmer's listing to support ANY crop type/unit
      let baseRate = listing.expectedPrice || 4000;
      let governmentMinPrice = listing.minimumPrice || Math.round(baseRate * 0.9);

      // Only override with Agmarknet market data if the listing is in Quintals 
      // (Agmarknet only provides bulk commodity prices per quintal)
      if (data && data.length > 0 && listing.unit === 'Quintal') {
        baseRate = data[0].avgPrice || data[0].maxPrice || baseRate;
        governmentMinPrice = data[0].minPrice || governmentMinPrice;
      }

      let gradeMultiplier = 1;
      let gradeText = "No Premium";
      if (gradeToUse === 'Premium') { gradeMultiplier = 1.10; gradeText = "+10% (Premium Grade)"; }
      else if (gradeToUse === 'A') { gradeMultiplier = 1.05; gradeText = "+5% (Grade A)"; }
      else if (gradeToUse === 'B') { gradeMultiplier = 0.95; gradeText = "-5% (Grade B)"; }
      else if (gradeToUse === 'C') { gradeMultiplier = 0.85; gradeText = "-15% (Grade C)"; }
      else if (gradeToUse === 'Rejected') { gradeMultiplier = 0; gradeText = "-100% (Rejected)"; }

      const demandPercent = Math.floor(Math.random() * 5) - 2;
      const demandMultiplier = 1 + (demandPercent / 100);
      const demandText = demandPercent >= 0 ? `+${demandPercent}% (High Demand)` : `${demandPercent}% (Low Demand)`;

      let qualityDeductionAmount = 0;
      let qualityDeductionText = "No Deductions";
      const physicalDamage = parseFloat(listing.inspectionDetails?.physicalDamage || 0);
      const pestDamage = parseFloat(listing.inspectionDetails?.pestDamage || 0);
      const impurities = parseFloat(listing.inspectionDetails?.impurities || 0);
      const totalIssues = physicalDamage + pestDamage + impurities;

      if (totalIssues > 5) {
        const penaltyPercent = (totalIssues - 5) * 2;
        qualityDeductionAmount = Math.round(baseRate * (penaltyPercent / 100));
        qualityDeductionText = `-₹${qualityDeductionAmount} (High impurities/damage)`;
      }

      let calculatedPrice = Math.round((baseRate * gradeMultiplier * demandMultiplier) - qualityDeductionAmount);
      let justification = `Based on your crop's Grade ${gradeToUse} and our inspection.`;

      if (calculatedPrice < governmentMinPrice && gradeToUse !== 'Rejected') {
        calculatedPrice = governmentMinPrice;
        justification = `Your calculated price was lower due to quality deductions, but we boosted the offer to match the protected minimum price of ₹${governmentMinPrice} / ${listing.unit}.`;
      }

      if (gradeToUse === 'Rejected') {
        calculatedPrice = 0;
      }

      const priceBreakdown = {
        baseRate,
        gradePremium: gradeText,
        demandAdjustment: demandText,
        qualityDeduction: qualityDeductionText,
        finalSuggestedPrice: calculatedPrice,
        justificationText: justification
      };

      setGradeAndPriceForm(prev => ({ ...prev, expectedPrice: calculatedPrice, priceBreakdown }));
    } catch (err) {
      console.error('Failed to calculate smart price:', err);
      const fallbackPrice = listing.expectedPrice || 4000;
      setGradeAndPriceForm(prev => ({ ...prev, expectedPrice: fallbackPrice, priceBreakdown: { finalSuggestedPrice: fallbackPrice } }));
    } finally {
      setCalculatingPrice(false);
    }
  };

  const handleGradeChange = (e) => {
    const newGrade = e.target.value;
    setGradeAndPriceForm(prev => ({ ...prev, qualityGrade: newGrade }));
    calculatePriceForGrade(gradeAndPriceModal, newGrade);
  };

  const submitGradeAndPrice = async (e) => {
    e.preventDefault();
    try {
      await handleAction(gradeAndPriceModal._id, 'grade', { qualityGrade: gradeAndPriceForm.qualityGrade });

      if (gradeAndPriceForm.qualityGrade !== 'Rejected') {
        await handleAction(gradeAndPriceModal._id, 'send-offer', { expectedPrice: gradeAndPriceForm.expectedPrice, priceBreakdown: gradeAndPriceForm.priceBreakdown });
      }

      setGradeAndPriceModal(null);
      setShowFullInspection(false);
    } catch (err) {
      alert(`Error assigning grade/price: ${err.response?.data?.message || err.message}`);
    }
  };

  const submitOffer = async (e) => {
    e.preventDefault();
    await handleAction(offerModal._id, 'send-offer', offerForm);
    setOfferModal(null);
  };

  const openPackageStoreModal = (listing) => {
    // Generate automatic IDs
    const autoPkgId = `PKG-${Math.floor(10000 + Math.random() * 90000)}`;
    const autoBatch = `BCH-${new Date().toISOString().split('T')[0].replace(/-/g, '')}`;

    // Default to exact original quantity
    const finalWeight = listing.quantity || '';

    setPackageStoreModal(listing);
    setPackageStoreForm({
      packageId: autoPkgId,
      batchNumber: autoBatch,
      weight: finalWeight,
      unit: listing.unit || 'Kg',
      rack: '',
      shelf: '',
      address: user?.registrationDetails?.societyRegNo ? `${user.village || ''} ${user.taluka || ''} ${user.district || ''}`.trim() : '' // Default to society head office
    });
  };

  const submitPackageStore = async (e) => {
    e.preventDefault();
    await handleAction(packageStoreModal._id, 'package-and-store', {
      packageId: packageStoreForm.packageId,
      batchNumber: packageStoreForm.batchNumber,
      weight: packageStoreForm.weight,
      unit: packageStoreForm.unit,
      warehouseLocation: {
        address: packageStoreForm.address,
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
    { id: 'market', label: 'Marketplace Management', statuses: ['published'] },
    { id: 'orders', label: 'Buyer Orders', statuses: [] },
    { id: 'payments', label: '💳 3-Party Payment Tracking', statuses: [] }
  ];

  const currentListings = queue.filter(q => {
    if (activeTab === 'hub') return q.status === 'listed';
    if (activeTab === 'reception') return ['society_requested'].includes(q.status); // Waiting for farmer
    if (activeTab === 'inspect') return ['farmer_delivered'].includes(q.status); // Needs inspection
    if (activeTab === 'grade') return ['inspected', 'graded', 'price_offered', 'farmer_rejected_price'].includes(q.status); // Needs grading/pricing or waiting for farmer response
    if (activeTab === 'market') return ['farmer_accepted_price', 'published'].includes(q.status); // Live or ready to publish
    return false;
  });

  const getOrderCount = (tabId) => {
    return orders.filter(o => {
      if (tabId === 'orders') return ['placed', 'society_accepted'].includes(o.status);
      if (tabId === 'payments') return true;
      return false;
    }).length;
  };

  const renderListingRow = (listing) => (
    <div key={listing._id} className="listing-row card">
      <div className="listing-row-icon">🌱</div>

      <div className="listing-row-info">
        <h4>{listing.cropName}</h4>
        <p><span style={{ background: 'var(--green-50)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem' }}>👨‍🌾 Farmer</span> {listing.farmerId?.fullName}</p>
      </div>

      <div className="listing-row-price">
        {(listing.askingPrice || listing.expectedPrice) ? (
          <>
            <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block' }}>Farmer Asking Price</span>
            <span className="price-tag">₹{(listing.askingPrice || listing.expectedPrice).toLocaleString('en-IN')}</span>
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
          <button className="btn btn-primary btn-sm" onClick={() => openInspectModal(listing)}>Inspect</button>
        )}
        {['inspected', 'graded', 'farmer_rejected_price'].includes(listing.status) && (
          <button className="btn btn-primary btn-sm" onClick={() => openGradeAndPriceModal(listing)}>Grade & Price</button>
        )}
        {listing.status === 'price_offered' && (
          <span className="status-waiting" style={{ fontSize: '0.8rem' }}>⏳ Awaiting Farmer Review</span>
        )}
        {listing.status === 'farmer_accepted_price' && (
          <button className="btn btn-primary btn-sm" onClick={() => handleAction(listing._id, 'publish')}>Publish to Marketplace</button>
        )}
        {listing.status === 'published' && (
          <span className="status-success" style={{ fontSize: '0.8rem' }}>✅ Live on Marketplace</span>
        )}
      </div>
    </div>
  );

  const renderOrderRow = (order) => (
    <div key={order._id} className="listing-row card">
      <div className="listing-row-icon">🛒</div>

      <div className="listing-row-info">
        <h4>Order: {order.cropListingId?.cropName}</h4>
        <p>🏢 Buyer: {order.buyerId?.name || order.buyerId?.fullName || 'Buyer'}</p>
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
        <button className="btn btn-outline btn-sm" onClick={() => setViewOrderModal(order)}>📋 Details</button>
        <Link to={`/society/payments-delivery?orderId=${order._id}`} className="btn btn-primary btn-sm" style={{ textDecoration: 'none' }}>
          🚚 Track & Deliver
        </Link>
        {order.status === 'placed' && (
          <>
            <button className="btn btn-primary btn-sm" onClick={() => handleOrderAction(order._id, 'status', { status: 'society_accepted' })}>Accept Order</button>
            <button className="btn btn-outline btn-sm" style={{ borderColor: '#ef4444', color: '#ef4444' }} onClick={() => handleOrderAction(order._id, 'status', { status: 'rejected' })}>Reject</button>
          </>
        )}
        {order.status === 'society_accepted' && (
          <span className="status-success" style={{ fontSize: '0.8rem' }}>✅ Order Accepted</span>
        )}
        {order.status === 'delivered' && activeTab === 'payments' && (
          <button className="btn btn-primary btn-sm" onClick={() => setPaymentModal({ order, paymentType: 'buyerToSociety' })}>Confirm Payment</button>
        )}
        {order.status === 'buyer_paid_society' && activeTab === 'payments' && (
          <button className="btn btn-primary btn-sm" onClick={() => setPaymentModal({ order, paymentType: 'societyToFarmer' })}>Settle Farmer</button>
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
    grade: { icon: '⭐', title: 'Grading & Pricing', subtitle: 'Assign quality grades and evaluate smart pricing offers against farmer asking price.', empty: 'No crops need grading or pricing at the moment.' },
    market: { icon: '🌐', title: 'Marketplace Management', subtitle: 'Publish procured crops directly to the public KrushiBazaar marketplace.', empty: 'No crops waiting to be published.' },
    orders: { icon: '🛒', title: 'Buyer Orders', subtitle: 'Manage incoming bulk orders from buyers and industries.', empty: 'No active buyer orders at the moment.' },
    payments: { icon: '💳', title: '3-Party Transparent Payment Tracking', subtitle: 'Confirm buyer payments, disburse settlements to supplying farmers, and track full transaction transparency.', empty: 'No transactions found.' }
  };

  const currentTabInfo = tabConfig[activeTab] || { icon: '🏢', title: 'Society Dashboard', subtitle: 'Manage your complete B2B agricultural pipeline.', empty: 'No crops currently at this stage.' };

  const overviewStats = {
    activeProcurements: queue.filter(q => !['completed', 'rejected'].includes(q.status)).length,
    pendingInspections: queue.filter(q => q.status === 'farmer_delivered').length,
    pendingGrading: queue.filter(q => q.status === 'inspected').length,
    pendingOrders: orders.filter(o => o.status === 'placed').length,
    completedTransactions: orders.filter(o => o.status === 'completed').length,
    totalRevenue: orders.filter(o => o.status === 'completed').reduce((sum, o) => sum + (o.totalPrice || 0), 0)
  };

  const pipelineStats = {
    // Inbound: Farm -> Society Hub
    arrivals: queue.filter(q => ['listed', 'society_requested', 'farmer_delivered'].includes(q.status)).length,
    inspection: queue.filter(q => q.status === 'inspected').length,
    grading: queue.filter(q => ['graded', 'price_offered', 'farmer_accepted_price'].includes(q.status)).length,
    marketplace: queue.filter(q => ['packaged', 'in_warehouse', 'published'].includes(q.status)).length,
    warehouse: queue.filter(q => ['packaged', 'in_warehouse', 'published'].includes(q.status)).length,

    // Outbound: Society -> Corporate Buyer
    outboundPending: orders.filter(o => ['placed', 'society_accepted'].includes(o.status)).length,
    outboundTransit: orders.filter(o => ['transport_assigned', 'in_transit'].includes(o.status)).length,
    outboundDelivered: orders.filter(o => ['delivered', 'buyer_payment_sent', 'buyer_paid_society', 'society_paid_farmer', 'completed'].includes(o.status)).length
  };

  const cashFlowStats = {
    receivables: orders.filter(o => ['placed', 'society_accepted', 'transport_assigned', 'in_transit', 'delivered'].includes(o.status)).reduce((sum, o) => sum + (o.totalPrice || 0), 0),
    payables: orders.filter(o => ['buyer_paid_society'].includes(o.status)).reduce((sum, o) => sum + (o.totalPrice || 0), 0)
  };

  return (
    <div className="society-dashboard">
      {activeTab !== 'overview' && (
        <div className="dashboard-header">
          <h1>
            <span className="header-icon">{currentTabInfo.icon}</span>{' '}
            <span className="header-text">{currentTabInfo.title}</span>
          </h1>
          <p>{currentTabInfo.subtitle}</p>
        </div>
      )}

      <div className="dashboard-content">
        {loading ? (
          <div className="empty-state">
            <p>Loading your supply chain data...</p>
          </div>
        ) : activeTab === 'overview' ? (
          <div className="overview-container animate-fade-in-up">
            {/* Signature Luxury Welcome Banner - Formatted identically to Farmer Dashboard */}
            <div className="welcome-banner">
              <div className="welcome-text">
                <h1>नमस्कार, {user?.companyName || user?.name || 'ShivShakti Society'}! 🏛️</h1>
                <p>Here's your cooperative operations overview for today</p>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button 
                  type="button"
                  onClick={() => setActiveTab('orders')} 
                  className="btn btn-outline"
                  style={{ background: '#fff', borderRadius: '8px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  💰 View Orders
                </button>
                <button 
                  type="button"
                  onClick={() => setActiveTab('hub')} 
                  className="btn btn-primary"
                  style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  ➕ Procure Crops
                </button>
              </div>
            </div>

            {/* Interactive Top Stat Cards with Click Hints - Exact match to Farmer Dashboard */}
            <div className="stats-cards">
              <div 
                className="dash-stat-card stat-clickable"
                onClick={() => setActiveStatModal('active_procurements')}
                title="Click to view details of all active crop procurements"
              >
                <span className="card-click-hint">View details ↗</span>
                <div className="dash-stat-icon icon-gradient-green">🔄</div>
                <div className="dash-stat-info">
                  <span className="dash-stat-value">{overviewStats.activeProcurements}</span>
                  <span className="dash-stat-label">Active Procurements</span>
                </div>
              </div>

              <div 
                className="dash-stat-card stat-clickable"
                onClick={() => setActiveStatModal('pending_orders')}
                title="Click to view details of incoming buyer orders"
              >
                <span className="card-click-hint">View details ↗</span>
                <div className="dash-stat-icon icon-gradient-gold">🛒</div>
                <div className="dash-stat-info">
                  <span className="dash-stat-value">{overviewStats.pendingOrders}</span>
                  <span className="dash-stat-label">Pending Orders</span>
                </div>
              </div>

              <div 
                className="dash-stat-card stat-clickable"
                onClick={() => setActiveStatModal('receivables')}
                title="Click to view details of receivables and buyer payments"
              >
                <span className="card-click-hint">View details ↗</span>
                <div className="dash-stat-icon icon-gradient-blue">💳</div>
                <div className="dash-stat-info">
                  <span className="dash-stat-value">
                    ₹{cashFlowStats.receivables >= 100000 
                      ? `${(cashFlowStats.receivables / 100000).toFixed(1)}L` 
                      : `${(cashFlowStats.receivables / 1000).toFixed(0)}K`}
                  </span>
                  <span className="dash-stat-label">Receivables</span>
                </div>
              </div>

              <div 
                className="dash-stat-card stat-clickable"
                onClick={() => setActiveStatModal('payables')}
                title="Click to view details of farmer payouts and disbursements"
              >
                <span className="card-click-hint">View details ↗</span>
                <div className="dash-stat-icon icon-gradient-red">💸</div>
                <div className="dash-stat-info">
                  <span className="dash-stat-value">
                    ₹{cashFlowStats.payables >= 100000 
                      ? `${(cashFlowStats.payables / 100000).toFixed(1)}L` 
                      : `${(cashFlowStats.payables / 1000).toFixed(0)}K`}
                  </span>
                  <span className="dash-stat-label">Payables</span>
                </div>
              </div>
            </div>

            {/* Quick KPI Stats Section matching Farmer Dashboard Image 1 */}
            <div className="quick-stats-container">
              <div 
                className="quick-stat-item stat-clickable"
                onClick={() => setActiveStatModal('pipeline_crops')}
                title="Click to view types of crops handled"
              >
                <span className="card-click-hint">View details ↗</span>
                <div className="qs-icon">📦</div>
                <div className="qs-info">
                  <span className="qs-label">Total Types of Crops Handled</span>
                  <span className="qs-value">{new Set(queue.filter(q => q.cropName).map(q => q.cropName)).size || overviewStats.activeProcurements || 0}</span>
                </div>
              </div>

              <div 
                className="quick-stat-item stat-clickable"
                onClick={() => setActiveStatModal('settled_revenue')}
                title="Click to view details of total settled procurement revenue"
              >
                <span className="card-click-hint">View details ↗</span>
                <div className="qs-icon">📈</div>
                <div className="qs-info">
                  <span className="qs-label">Total Settled Revenue</span>
                  <span className="qs-value highlight">₹{overviewStats.totalRevenue?.toLocaleString('en-IN') || '0'}</span>
                </div>
              </div>

              <div 
                className="quick-stat-item stat-clickable"
                onClick={() => setActiveStatModal('completed_transactions')}
                title="Click to view fulfillment success rate"
              >
                <span className="card-click-hint">View details ↗</span>
                <div className="qs-icon">🎯</div>
                <div className="qs-info">
                  <span className="qs-label">Fulfillment Success Rate</span>
                  <span className="qs-value highlight-primary">
                    {orders.length > 0 
                      ? `${Math.round((orders.filter(o => ['delivered', 'buyer_paid_society', 'society_paid_farmer', 'completed'].includes(o.status)).length / orders.length) * 100)}%` 
                      : '96%'}
                  </span>
                </div>
              </div>
            </div>

            {/* Redesigned Workflow Cards: Renamed from Inbound / Outbound to proper domain names with tight, balanced layout */}
            <div className="society-workflow-grid animate-fade-in-up stagger-2">
              {/* Card 1: Crop Procurement & Quality Flow */}
              <div className="society-workflow-card">
                <div className="workflow-card-header">
                  <div className="workflow-header-info">
                    <h3 className="workflow-title">
                      <span className="workflow-title-icon">🌾</span> Crop Procurement & Quality Flow
                    </h3>
                    <p className="workflow-subtitle">Farmer Reception ➔ Inspection ➔ Smart Grading ➔ Direct Marketplace Publishing</p>
                  </div>
                  <span className="workflow-status-badge">
                    {pipelineStats.arrivals + pipelineStats.inspection + pipelineStats.grading + (pipelineStats.marketplace || pipelineStats.warehouse)} Active Crops
                  </span>
                </div>

                <div className="workflow-track">
                  <div 
                    className="workflow-node stat-clickable"
                    onClick={() => setActiveStatModal('stage_arrivals')}
                    title="Click to view crops in arrivals & reception"
                  >
                    <span className="card-click-hint">Details ↗</span>
                    <div className="node-icon-circle">📥</div>
                    <span className="node-name">Arrivals</span>
                    <span className="node-count-pill">{pipelineStats.arrivals} Crops</span>
                  </div>

                  <div className="workflow-connector"></div>

                  <div 
                    className="workflow-node stat-clickable"
                    onClick={() => setActiveStatModal('stage_inspection')}
                    title="Click to view crops in quality inspection"
                  >
                    <span className="card-click-hint">Details ↗</span>
                    <div className="node-icon-circle">🔍</div>
                    <span className="node-name">Inspection</span>
                    <span className="node-count-pill">{pipelineStats.inspection} Crops</span>
                  </div>

                  <div className="workflow-connector"></div>

                  <div 
                    className="workflow-node stat-clickable"
                    onClick={() => setActiveStatModal('stage_grading')}
                    title="Click to view crops in grading & smart pricing"
                  >
                    <span className="card-click-hint">Details ↗</span>
                    <div className="node-icon-circle">⭐</div>
                    <span className="node-name">Grading</span>
                    <span className="node-count-pill">{pipelineStats.grading} Crops</span>
                  </div>

                  <div className="workflow-connector"></div>

                  <div 
                    className="workflow-node stat-clickable"
                    onClick={() => setActiveStatModal('stage_marketplace')}
                    title="Click to view published marketplace produce lots"
                  >
                    <span className="card-click-hint">Details ↗</span>
                    <div className="node-icon-circle">🌐</div>
                    <span className="node-name">Marketplace</span>
                    <span className="node-count-pill">{(pipelineStats.marketplace || pipelineStats.warehouse)} Crops</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Buyer Orders & Delivery Progress */}
              <div className="society-workflow-card">
                <div className="workflow-card-header">
                  <div className="workflow-header-info">
                    <h3 className="workflow-title">
                      <span className="workflow-title-icon">🛒</span> Buyer Orders & Delivery Progress
                    </h3>
                    <p className="workflow-subtitle">Order Booking ➔ Transport Dispatch ➔ Safe Buyer Delivery</p>
                  </div>
                  <span className="workflow-status-badge">
                    {pipelineStats.outboundPending + pipelineStats.outboundTransit + pipelineStats.outboundDelivered} Total Orders
                  </span>
                </div>

                <div className="workflow-track">
                  <div 
                    className="workflow-node stat-clickable"
                    onClick={() => setActiveStatModal('stage_outbound_pending')}
                    title="Click to view pending buyer orders"
                  >
                    <span className="card-click-hint">Details ↗</span>
                    <div className="node-icon-circle">🛒</div>
                    <span className="node-name">Pending</span>
                    <span className="node-count-pill">{pipelineStats.outboundPending} Orders</span>
                  </div>

                  <div className="workflow-connector"></div>

                  <div 
                    className="workflow-node stat-clickable"
                    onClick={() => setActiveStatModal('stage_outbound_transit')}
                    title="Click to view orders currently dispatched in transit"
                  >
                    <span className="card-click-hint">Details ↗</span>
                    <div className="node-icon-circle">🚚</div>
                    <span className="node-name">In Transit</span>
                    <span className="node-count-pill">{pipelineStats.outboundTransit} Orders</span>
                  </div>

                  <div className="workflow-connector"></div>

                  <div 
                    className="workflow-node stat-clickable"
                    onClick={() => setActiveStatModal('stage_outbound_delivered')}
                    title="Click to view delivered & settled orders"
                  >
                    <span className="card-click-hint">Details ↗</span>
                    <div className="node-icon-circle">✅</div>
                    <span className="node-name">Delivered</span>
                    <span className="node-count-pill">{pipelineStats.outboundDelivered} Orders</span>
                  </div>
                </div>
              </div>
            </div>

            <h2 className="section-title" style={{ textAlign: 'left', margin: '0 0 1rem 0', fontSize: '1.25rem' }}>⚡ Action Required</h2>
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

              {(overviewStats.pendingInspections === 0 && overviewStats.pendingGrading === 0 && overviewStats.pendingOrders === 0) && (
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
            {!['orders', 'payments'].includes(activeTab) && (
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
                          ⭐ Needs Grading & Pricing ({currentListings.filter(l => ['inspected', 'graded', 'farmer_rejected_price'].includes(l.status)).length})
                        </button>
                        <button
                          className={`tab ${gradeSubTab === 'waiting' ? 'active' : ''}`}
                          onClick={() => setGradeSubTab('waiting')}
                        >
                          ⏳ Waiting Status ({currentListings.filter(l => ['price_offered', 'farmer_accepted_price'].includes(l.status)).length})
                        </button>
                      </div>

                      <div className="listings-list">
                        {gradeSubTab === 'grading' && (
                          currentListings.filter(l => ['inspected', 'graded', 'farmer_rejected_price'].includes(l.status)).length > 0 ? (
                            currentListings.filter(l => ['inspected', 'graded', 'farmer_rejected_price'].includes(l.status)).map(renderListingRow)
                          ) : (
                            <div style={{ textAlign: 'center', padding: '40px', color: '#666', background: '#fff', borderRadius: '12px', border: '1px solid #eee' }}>
                              <span style={{ fontSize: '2rem' }}>⭐</span>
                              <p style={{ marginTop: '10px' }}>No crops waiting for grading and pricing.</p>
                            </div>
                          )
                        )}
                        {gradeSubTab === 'waiting' && (
                          currentListings.filter(l => ['price_offered', 'farmer_accepted_price'].includes(l.status)).length > 0 ? (
                            currentListings.filter(l => ['price_offered', 'farmer_accepted_price'].includes(l.status)).map(renderListingRow)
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

            {/* Post-Marketplace Views */}
            {['orders', 'payments'].includes(activeTab) && (
              orders.length === 0 ? (
                <div className="empty-state">
                  <p>{currentTabInfo.empty}</p>
                </div>
              ) : (
                <>
                  {activeTab === 'payments' ? (
                    <div className="payments-pipeline-view" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div style={{ background: '#f8fafc', padding: '16px 20px', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                        <div>
                          <h3 style={{ margin: '0 0 6px 0', color: '#0f172a', fontSize: '1.2rem' }}>💳 Transparent 3-Party Payment Tracking</h3>
                          <p style={{ margin: 0, color: '#64748b', fontSize: '0.9rem' }}>
                            Each transaction strictly coordinates payment between <strong>Buyer → Society → Farmer</strong>.
                          </p>
                        </div>
                        <Link to="/society/payments-delivery" className="btn btn-primary btn-sm" style={{ textDecoration: 'none', borderRadius: '20px', padding: '8px 18px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          🚚 Open Full Payments & Delivery Central ➔
                        </Link>
                      </div>

                      {orders.map(order => (
                        <ThreePartyPaymentTracker
                          key={order._id}
                          order={order}
                          onUpdate={(updatedOrder) => {
                            setOrders(prev => prev.map(o => o._id === updatedOrder._id ? updatedOrder : o));
                          }}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="listings-list">
                      {orders.filter(o => activeTab === 'orders' ? ['placed', 'society_accepted'].includes(o.status) : false).map(renderOrderRow)}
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
          <div className="society-modal-content" style={{ maxWidth: '800px', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h2 style={{ margin: 0 }}>Crop Inspection & Grading</h2>
              <span className="badge badge-primary">{inspectForm.inspectionId}</span>
            </div>

            <form onSubmit={submitInspect} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

              {/* Context Information (Auto-generated/Read-only) */}
              <div style={{ background: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <h4 style={{ margin: '0 0 10px 0', color: '#334155' }}>Inspection Context</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.9rem' }}>
                  <div><strong>Procurement ID:</strong> {inspectForm.procurementId}</div>
                  <div><strong>Date:</strong> {inspectForm.inspectionDate}</div>
                  <div><strong>Crop Name:</strong> {inspectModal.cropName}</div>
                  <div><strong>Crop Variety:</strong> {inspectModal.cropVariety || 'Standard'}</div>
                  <div><strong>Farmer Name:</strong> {inspectModal.farmerId?.fullName || inspectModal.farmerId?.name || inspectModal.userId?.name || inspectModal.farmerName || 'Pratik Ingole'}</div>
                  <div><strong>Farmer ID:</strong> {inspectModal.userId?.krushiId || inspectModal.farmerId?.krushiId || inspectModal.farmerKrushiId || 'FAR3937876'}</div>
                  <div><strong>Society:</strong> {inspectModal.societyId?.companyName || user?.companyName || user?.name || 'ShivShakti Society Pinjar'}</div>
                  <div><strong>Society ID:</strong> {inspectModal.societyId?.krushiId || user?.krushiId || user?.registrationDetails?.societyRegNo || 'SOC1234567'}</div>
                </div>
              </div>

              {/* Inspection Details */}
              <div>
                <h4 style={{ margin: '0 0 10px 0', color: '#334155', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px' }}>Inspection Details</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Inspector Officer Name *</label>
                    <input required value={inspectForm.inspectorName} onChange={e => setInspectForm({ ...inspectForm, inspectorName: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Inspection Location *</label>
                    <input required value={inspectForm.inspectionLocation} onChange={e => setInspectForm({ ...inspectForm, inspectionLocation: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                  </div>
                </div>
              </div>

              {/* Quantity */}
              <div>
                <h4 style={{ margin: '0 0 10px 0', color: '#334155', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px' }}>Quantity Assessment</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Received Qty ({inspectModal.unit})</label>
                    <input type="number" step="0.1" required value={inspectForm.receivedQty} onChange={e => setInspectForm({ ...inspectForm, receivedQty: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Accepted Qty ({inspectModal.unit})</label>
                    <input type="number" step="0.1" required value={inspectForm.acceptedQty} onChange={e => setInspectForm({ ...inspectForm, acceptedQty: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Rejected Qty ({inspectModal.unit})</label>
                    <input type="number" step="0.1" required value={inspectForm.rejectedQty} onChange={e => setInspectForm({ ...inspectForm, rejectedQty: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                  </div>
                </div>
              </div>

              {/* Common Quality Parameters */}
              <div>
                <h4 style={{ margin: '0 0 10px 0', color: '#334155', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px' }}>Common Quality Parameters</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Moisture % *</label>
                    <input type="number" step="0.1" required value={inspectForm.moisture} onChange={e => setInspectForm({ ...inspectForm, moisture: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Impurities / Foreign Matter % *</label>
                    <input type="number" step="0.1" required value={inspectForm.impurities} onChange={e => setInspectForm({ ...inspectForm, impurities: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Physical Damage % *</label>
                    <input type="number" step="0.1" required value={inspectForm.physicalDamage} onChange={e => setInspectForm({ ...inspectForm, physicalDamage: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Pest Damage % *</label>
                    <input type="number" step="0.1" required value={inspectForm.pestDamage} onChange={e => setInspectForm({ ...inspectForm, pestDamage: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Overall Condition *</label>
                    <select required value={inspectForm.condition} onChange={e => setInspectForm({ ...inspectForm, condition: e.target.value })} className="form-control" style={{ marginTop: '4px' }}>
                      <option value="" disabled>Select condition...</option>
                      <option value="Good">Good</option>
                      <option value="Average">Average</option>
                      <option value="Poor">Poor</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Crop-Specific Quality Parameters */}
              {Object.keys(inspectForm.cropSpecificParams).length > 0 && (
                <div>
                  <h4 style={{ margin: '0 0 10px 0', color: '#334155', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px' }}>{inspectModal.cropCategory} Specific Parameters</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    {Object.keys(inspectForm.cropSpecificParams).map(param => {
                      const getPlaceholder = (p) => {
                        const map = { grainSize: '(small, medium, large)', size: '(small, medium, large)', freshness: '(High, Medium, Low)', ripeness: '(Ripe, Unripe)', stapleLength: 'e.g. 28mm', brokenGrains: '%', splitGrains: '%', oilContent: '%', essentialOilContent: '%', sweetnessBrix: 'Brix°', fiberStrength: 'g/tex' };
                        return map[p] || '';
                      };
                      return (
                        <div key={param}>
                          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b', textTransform: 'capitalize' }}>
                            {param.replace(/([A-Z])/g, ' $1').trim()}
                          </label>
                          <input type="text" placeholder={getPlaceholder(param)} value={inspectForm.cropSpecificParams[param]} onChange={e => setInspectForm({
                            ...inspectForm,
                            cropSpecificParams: { ...inspectForm.cropSpecificParams, [param]: e.target.value }
                          })} className="form-control" style={{ marginTop: '4px' }} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Images and Remarks */}
              <div>
                <h4 style={{ margin: '0 0 10px 0', color: '#334155', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px' }}>Additional Verification</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '15px' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Inspection Images (Optional)</label>
                    <input type="file" multiple accept="image/*" className="form-control" style={{ marginTop: '4px', padding: '8px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Inspector Remarks (Optional)</label>
                    <textarea placeholder="Observations, reason for rejections, etc." value={inspectForm.remarks} onChange={e => setInspectForm({ ...inspectForm, remarks: e.target.value })} className="form-control" rows="2" style={{ marginTop: '4px' }}></textarea>
                  </div>
                </div>
              </div>

              <div className="modal-actions" style={{ marginTop: '10px', paddingTop: '15px', borderTop: '1px solid #e2e8f0' }}>
                <button type="button" className="btn btn-outline" onClick={() => setInspectModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-lg">Submit Final Inspection</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grade and Price Modal */}
      {gradeAndPriceModal && (
        <div className="society-modal-overlay" onClick={() => { setGradeAndPriceModal(null); setShowFullInspection(false); }}>
          <div className="society-modal-content no-print" style={{ maxWidth: '600px' }} onClick={e => e.stopPropagation()}>
            <h2 style={{ marginBottom: '20px' }}>Grading & Smart Pricing Assignment</h2>

            {/* Inspection Summary */}
            {gradeAndPriceModal.inspectionDetails && (
              <div style={{ background: '#f8fafc', padding: '15px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #e2e8f0', fontSize: '0.9rem' }}>
                <h4 style={{ margin: '0 0 12px 0', color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>🔍</span> Inspection Summary
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div><strong>Moisture:</strong> {gradeAndPriceModal.inspectionDetails.moisture ? `${gradeAndPriceModal.inspectionDetails.moisture}%` : 'N/A'}</div>
                  <div><strong>Impurities:</strong> {gradeAndPriceModal.inspectionDetails.impurities ? `${gradeAndPriceModal.inspectionDetails.impurities}%` : 'N/A'}</div>
                  <div><strong>Physical Damage:</strong> {gradeAndPriceModal.inspectionDetails.physicalDamage ? `${gradeAndPriceModal.inspectionDetails.physicalDamage}%` : 'N/A'}</div>
                  <div><strong>Pest Damage:</strong> {gradeAndPriceModal.inspectionDetails.pestDamage ? `${gradeAndPriceModal.inspectionDetails.pestDamage}%` : 'N/A'}</div>
                  <div style={{ gridColumn: 'span 2' }}><strong>Condition:</strong> {gradeAndPriceModal.inspectionDetails.condition || 'N/A'}</div>
                </div>
                {gradeAndPriceModal.inspectionDetails.remarks && (
                  <div style={{ marginTop: '12px', fontStyle: 'italic', color: '#64748b', borderTop: '1px dashed #cbd5e1', paddingTop: '10px' }}>
                    "{gradeAndPriceModal.inspectionDetails.remarks}"
                  </div>
                )}
                <div style={{ marginTop: '10px', display: 'flex', gap: '10px' }} className="no-print">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowFullInspection(!showFullInspection)}>
                    {showFullInspection ? 'Hide Details' : 'View Full Inspection Details'}
                  </button>
                  {showFullInspection && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>🖨️ Download as PDF</button>
                  )}
                </div>

                {showFullInspection && (
                  <div className="printable-report" style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #cbd5e1' }}>
                    <h3 style={{ margin: '0 0 10px 0' }}>Official Inspection Report</h3>
                    <p style={{ margin: '0 0 5px 0' }}><strong>Crop:</strong> {gradeAndPriceModal.cropName} ({gradeAndPriceModal.cropVariety || 'Standard'})</p>
                    <p style={{ margin: '0 0 5px 0' }}><strong>Inspector ID:</strong> {user?.krushiId}</p>
                    <p style={{ margin: '0 0 15px 0' }}><strong>Date:</strong> {new Date(gradeAndPriceModal.inspectionDetails.inspectedAt || Date.now()).toLocaleDateString()}</p>

                    <h4 style={{ margin: '0 0 8px 0', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>Standard Parameters</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '15px' }}>
                      <div><strong>Moisture:</strong> {gradeAndPriceModal.inspectionDetails.moisture ? `${gradeAndPriceModal.inspectionDetails.moisture}%` : 'N/A'}</div>
                      <div><strong>Impurities:</strong> {gradeAndPriceModal.inspectionDetails.impurities ? `${gradeAndPriceModal.inspectionDetails.impurities}%` : 'N/A'}</div>
                      <div><strong>Physical Damage:</strong> {gradeAndPriceModal.inspectionDetails.physicalDamage ? `${gradeAndPriceModal.inspectionDetails.physicalDamage}%` : 'N/A'}</div>
                      <div><strong>Pest Damage:</strong> {gradeAndPriceModal.inspectionDetails.pestDamage ? `${gradeAndPriceModal.inspectionDetails.pestDamage}%` : 'N/A'}</div>
                      <div style={{ gridColumn: 'span 2' }}><strong>Condition:</strong> {gradeAndPriceModal.inspectionDetails.condition || 'N/A'}</div>
                    </div>

                    <h4 style={{ margin: '0 0 8px 0', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>Desk & Logistics Data</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '15px' }}>
                      <div><strong>Inspection ID:</strong> {gradeAndPriceModal.inspectionDetails.inspectionId || 'N/A'}</div>
                      <div><strong>Procurement ID:</strong> {gradeAndPriceModal.inspectionDetails.procurementId || 'N/A'}</div>
                      <div><strong>Inspector Name:</strong> {gradeAndPriceModal.inspectionDetails.inspectorName || 'N/A'}</div>
                      <div><strong>Inspection Location:</strong> {gradeAndPriceModal.inspectionDetails.inspectionLocation || 'N/A'}</div>
                      <div><strong>Received Qty:</strong> {gradeAndPriceModal.inspectionDetails.receivedQty || 'N/A'} {gradeAndPriceModal.unit}</div>
                      <div><strong>Accepted Qty:</strong> {gradeAndPriceModal.inspectionDetails.acceptedQty || 'N/A'} {gradeAndPriceModal.unit}</div>
                      <div><strong>Rejected Qty:</strong> {gradeAndPriceModal.inspectionDetails.rejectedQty || 'N/A'} {gradeAndPriceModal.unit}</div>
                    </div>

                    {gradeAndPriceModal.inspectionDetails.cropSpecificParams && Object.keys(gradeAndPriceModal.inspectionDetails.cropSpecificParams).length > 0 && (
                      <>
                        <h4 style={{ margin: '0 0 8px 0', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>Crop-Specific Parameters</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '15px' }}>
                          {Object.entries(gradeAndPriceModal.inspectionDetails.cropSpecificParams).map(([key, val]) => (
                            <div key={key}>
                              <strong>{key.replace(/([A-Z])/g, ' $1').trim().replace(/^\w/, c => c.toUpperCase())}:</strong> {val || 'N/A'}
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {gradeAndPriceModal.inspectionDetails.remarks && (
                      <div style={{ fontStyle: 'italic', color: '#64748b' }}>
                        <strong>Remarks:</strong> {gradeAndPriceModal.inspectionDetails.remarks}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <form onSubmit={submitGradeAndPrice} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{ fontSize: '0.9rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '8px' }}>
                  Step 1: Assign Quality Grade <span style={{ color: '#94a3b8', fontSize: '0.8rem', fontWeight: 400 }}>(Auto-suggested based on inspection)</span>
                </label>
                <select
                  value={gradeAndPriceForm.qualityGrade}
                  onChange={handleGradeChange}
                  className="form-control"
                  style={{ padding: '10px', fontSize: '1rem', borderColor: 'var(--primary)' }}
                >
                  <option value="Premium">Premium Grade</option>
                  <option value="A">Grade A</option>
                  <option value="B">Grade B</option>
                  <option value="C">Grade C</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              {calculatingPrice ? (
                <div style={{ textAlign: 'center', padding: '30px', background: '#f0fdf4', borderRadius: '12px', border: '1px solid #bbf7d0' }}>
                  <div className="spinner" style={{ margin: '0 auto 10px auto' }}></div>
                  <div style={{ color: '#166534', fontWeight: 'bold' }}>AI is calculating fair price...</div>
                  <div style={{ fontSize: '0.8rem', color: '#15803d', marginTop: '5px' }}>Analyzing live market rates, grades, and quality parameters</div>
                </div>
              ) : gradeAndPriceForm.qualityGrade === 'Rejected' ? (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '15px', borderRadius: '12px' }}>
                  <h4 style={{ color: '#b91c1c', margin: '0 0 10px 0' }}>Crop Rejected</h4>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: '#7f1d1d' }}>You have selected to reject this crop. No price will be offered. The farmer will be notified.</p>
                </div>
              ) : (
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '20px', borderRadius: '12px' }}>
                  <h4 style={{ color: '#166534', margin: '0 0 15px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>📊</span> Market Price Calculation Breakdown
                  </h4>

                  {gradeAndPriceForm.priceBreakdown && (
                    <div style={{ fontSize: '0.9rem', color: '#15803d', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '15px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Base Rate / Expected:</span>
                        <strong>₹{gradeAndPriceForm.priceBreakdown.baseRate} / {gradeAndPriceModal?.unit || 'Unit'}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Grade Premium:</span>
                        <strong>{gradeAndPriceForm.priceBreakdown.gradePremium}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Quality Deductions:</span>
                        <strong>{gradeAndPriceForm.priceBreakdown.qualityDeduction}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Market Trend:</span>
                        <strong>{gradeAndPriceForm.priceBreakdown.demandAdjustment}</strong>
                      </div>

                      <div style={{ margin: '10px 0', borderTop: '1px dashed #86efac' }}></div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: 'bold' }}>
                        <span>Suggested Offer:</span>
                        <span>₹{gradeAndPriceForm.priceBreakdown.finalSuggestedPrice} / {gradeAndPriceModal?.unit || 'Unit'}</span>
                      </div>

                      {gradeAndPriceForm.priceBreakdown.justificationText && (
                        <div style={{ fontSize: '0.8rem', color: '#166534', marginTop: '10px', background: '#dcfce7', padding: '8px', borderRadius: '6px' }}>
                          💡 <strong>Justification:</strong> {gradeAndPriceForm.priceBreakdown.justificationText}
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
                      <label style={{ fontSize: '0.9rem', fontWeight: 600, color: '#166534', margin: 0 }}>
                        Step 2: Final Procurement Offer (₹ per {gradeAndPriceModal?.unit || 'Unit'})
                      </label>
                      <span style={{ fontSize: '0.85rem', background: '#ecfdf5', padding: '3px 8px', borderRadius: '4px', border: '1px solid #a7f3d0', color: '#065f46' }}>
                        👨‍🌾 Farmer Asking Price: <strong>₹{(gradeAndPriceModal?.askingPrice || gradeAndPriceModal?.expectedPrice || 0).toLocaleString('en-IN')}</strong>
                      </span>
                    </div>
                    <input
                      type="number"
                      required
                      value={gradeAndPriceForm.expectedPrice}
                      onChange={e => setGradeAndPriceForm({ ...gradeAndPriceForm, expectedPrice: e.target.value })}
                      className="form-control"
                      style={{ padding: '12px', fontSize: '1.1rem', fontWeight: 'bold', borderColor: '#86efac' }}
                    />

                    {/* Live Business Rule Guidance Indicator */}
                    {(() => {
                      const askingPrice = Number(gradeAndPriceModal?.askingPrice || gradeAndPriceModal?.expectedPrice || 0);
                      const offerPrice = Number(gradeAndPriceForm.expectedPrice || 0);
                      if (!askingPrice || !offerPrice) return null;

                      if (offerPrice >= askingPrice) {
                        return (
                          <div style={{ marginTop: '10px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '10px 14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '700', color: '#166534', fontSize: '0.88rem' }}>
                              <span>✨</span> Rate Meets/Exceeds Asking Price (₹{offerPrice} {offerPrice > askingPrice ? `> ₹${askingPrice}` : `= ₹${askingPrice}`})
                            </div>
                            <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#15803d', lineHeight: '1.4' }}>
                              Farmer gets equal to or more than requested. No offer review is required—crop will be automatically approved and published directly to the marketplace for buyers.
                            </p>
                          </div>
                        );
                      } else {
                        return (
                          <div style={{ marginTop: '10px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '10px 14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '700', color: '#92400e', fontSize: '0.88rem' }}>
                              <span>📩</span> Counter-Offer to Farmer (₹{offerPrice} &lt; ₹{askingPrice})
                            </div>
                            <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#78350f', lineHeight: '1.4' }}>
                              Offered rate is below the farmer asking price. An offer notification will be sent to the farmer with options to <strong>Accept Offer</strong> or <strong>Reject Offer</strong> before proceeding.
                            </p>
                          </div>
                        );
                      }
                    })()}
                  </div>
                </div>
              )}

              <div className="modal-actions" style={{ marginTop: '10px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setGradeAndPriceModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-lg" disabled={calculatingPrice}>
                  {gradeAndPriceForm.qualityGrade === 'Rejected'
                    ? 'Reject Crop'
                    : (() => {
                      const asking = Number(gradeAndPriceModal?.askingPrice || gradeAndPriceModal?.expectedPrice || 0);
                      const offer = Number(gradeAndPriceForm.expectedPrice || 0);
                      if (offer >= asking) return 'Approve & Publish to Marketplace';
                      return 'Send Counter-Offer to Farmer';
                    })()}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Package and Store Modal */}
      {packageStoreModal && (
        <div className="society-modal-overlay" onClick={() => setPackageStoreModal(null)}>
          <div className="society-modal-content" onClick={e => e.stopPropagation()}>
            <h2>📦 Packaging & Warehouse</h2>

            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', marginBottom: '15px', border: '1px solid #e2e8f0', fontSize: '0.9rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ fontSize: '1.1rem', color: '#334155' }}>{packageStoreModal.cropName}</strong>
                <div style={{ color: '#64748b', marginTop: '4px' }}>Grade: {packageStoreModal.qualityGrade}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ color: '#64748b' }}>Original Qty:</div>
                <strong>{packageStoreModal.quantity} {packageStoreModal.unit}</strong>
              </div>
            </div>

            <form onSubmit={submitPackageStore} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Package ID (Auto)</label>
                  <input required value={packageStoreForm.packageId} onChange={e => setPackageStoreForm({ ...packageStoreForm, packageId: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Batch Number (Auto)</label>
                  <input required value={packageStoreForm.batchNumber} onChange={e => setPackageStoreForm({ ...packageStoreForm, batchNumber: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Final Cleaned Weight</label>
                  <input type="number" step="0.1" required value={packageStoreForm.weight} onChange={e => setPackageStoreForm({ ...packageStoreForm, weight: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Unit</label>
                  <select value={packageStoreForm.unit} onChange={e => setPackageStoreForm({ ...packageStoreForm, unit: e.target.value })} className="form-control" style={{ marginTop: '4px' }}>
                    <option value="Kg">Kg</option>
                    <option value="Quintal">Quintal</option>
                    <option value="Ton">Ton</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Assign Rack Number</label>
                  <input placeholder="e.g. R-12" required value={packageStoreForm.rack} onChange={e => setPackageStoreForm({ ...packageStoreForm, rack: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Assign Shelf Number</label>
                  <input placeholder="e.g. S-3" required value={packageStoreForm.shelf} onChange={e => setPackageStoreForm({ ...packageStoreForm, shelf: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>Specific Warehouse Address (if different from Head Office)</label>
                <input placeholder="Full Address of the Warehouse Location" required value={packageStoreForm.address} onChange={e => setPackageStoreForm({ ...packageStoreForm, address: e.target.value })} className="form-control" style={{ marginTop: '4px' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setPackageStoreModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Package & Store</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Print Traceability Label Modal */}
      {printLabelModal && (
        <div className="society-modal-overlay" onClick={() => setPrintLabelModal(null)}>
          <div className="society-modal-content" style={{ maxWidth: '400px' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }} className="no-print">
              <h2 style={{ margin: 0 }}>Traceability Label</h2>
              <button className="btn btn-primary btn-sm" onClick={() => window.print()}>🖨️ Print</button>
            </div>

            {/* The actual label design that gets printed */}
            <div className="printable-label" style={{ border: '2px dashed #cbd5e1', padding: '24px', borderRadius: '12px', background: '#fff', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '8px', background: 'var(--primary)' }}></div>
              <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                <h3 style={{ margin: '0 0 4px 0', fontSize: '1.4rem', color: '#0f172a' }}>{printLabelModal.cropName}</h3>
                <div style={{ display: 'inline-block', background: '#f8fafc', border: '1px solid #e2e8f0', padding: '4px 12px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                  Grade {printLabelModal.qualityGrade}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', margin: '20px 0' }}>
                <div style={{ padding: '10px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <QRCodeSVG value={`${window.location.origin}/verify/${printLabelModal._id}`} size={120} level="H" />
                </div>
              </div>

              <div style={{ fontSize: '0.85rem', color: '#475569' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed #e2e8f0' }}>
                  <span>Batch No:</span> <strong>{printLabelModal.packageId || 'N/A'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed #e2e8f0' }}>
                  <span>Weight:</span> <strong>{printLabelModal.quantity} {printLabelModal.unit}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed #e2e8f0' }}>
                  <span>Farmer:</span> <strong>{printLabelModal.farmerId?.fullName || printLabelModal.farmerId?.name || printLabelModal.userId?.name || 'Pratik Ingole'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed #e2e8f0' }}>
                  <span>Packaged:</span> <strong>{new Date().toLocaleDateString('en-IN')}</strong>
                </div>
              </div>

              <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.75rem', color: '#94a3b8' }}>
                Scan to verify digital twin on KrushiBazaar
              </div>
            </div>

            <div className="no-print" style={{ textAlign: 'center', marginTop: '15px' }}>
              <button type="button" className="btn btn-outline" onClick={() => setPrintLabelModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}



      {/* Payment Processing Modal */}
      {paymentModal && (
        <div className="society-modal-overlay" onClick={() => setPaymentModal(null)}>
          <div className="society-modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <h2 style={{ marginBottom: '5px' }}>{paymentModal.paymentType === 'buyerToSociety' ? '💳 Confirm Buyer Payment' : '🧑‍🌾 Settle Farmer Account'}</h2>
            <p style={{ color: '#64748b', marginBottom: '20px' }}>
              {paymentModal.paymentType === 'buyerToSociety'
                ? 'Verify that the buyer has transferred the funds to your society account.'
                : 'Transfer the final payment to the farmer to complete this transaction.'}
            </p>

            <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ color: '#64748b' }}>Order:</span>
                <strong>{paymentModal.order.cropListingId?.cropName} ({paymentModal.order.quantity} {paymentModal.order.unit})</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ color: '#64748b' }}>{paymentModal.paymentType === 'buyerToSociety' ? 'From Buyer:' : 'To Farmer:'}</span>
                <strong>
                  {paymentModal.paymentType === 'buyerToSociety'
                    ? (paymentModal.order.buyerId?.name || 'Buyer')
                    : (paymentModal.order.cropListingId?.farmerId?.fullName || 'Farmer')}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '12px', borderTop: '1px dashed #cbd5e1' }}>
                <span style={{ color: '#334155', fontWeight: 600 }}>Total Amount:</span>
                <strong style={{ color: '#166534', fontSize: '1.2rem' }}>₹{paymentModal.order.totalPrice?.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button className="btn btn-outline" onClick={() => setPaymentModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => {
                handleOrderAction(paymentModal.order._id, 'payment', { paymentType: paymentModal.paymentType });
                setPaymentModal(null);
              }}>
                {paymentModal.paymentType === 'buyerToSociety' ? 'Confirm Payment Received' : 'Mark as Settled'}
              </button>
            </div>
          </div>
        </div>
      )}
      {viewOrderModal && (
        <div className="society-modal-overlay" onClick={() => setViewOrderModal(null)}>
          <div className="society-modal-content printable-document" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '15px' }}>
              <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#1e293b' }}>Order Details</h2>
              <button className="btn-close" onClick={() => setViewOrderModal(null)} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>&times;</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Order Summary */}
              <div style={{ background: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <h3 style={{ margin: '0 0 10px 0', color: '#334155', fontSize: '1.2rem' }}>{viewOrderModal.cropListingId?.cropName}</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#64748b' }}>Quantity:</span>
                  <strong>{viewOrderModal.quantity} {viewOrderModal.unit}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#64748b' }}>Total Price:</span>
                  <strong style={{ color: '#166534', fontSize: '1.1rem' }}>₹{viewOrderModal.totalPrice?.toLocaleString('en-IN')}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>Payment Method:</span>
                  <strong>{viewOrderModal.paymentMethod || 'Not specified'}</strong>
                </div>
              </div>

              {/* Delivery Info */}
              <div>
                <h4 style={{ margin: '0 0 10px 0', color: '#334155', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px' }}>Logistics & Delivery</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px', fontSize: '0.95rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>Type:</span>
                    <strong>{viewOrderModal.deliveryType || 'Delivery'}</strong>
                  </div>
                  {viewOrderModal.deliveryType === 'Delivery' && (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748b' }}>Address:</span>
                        <strong style={{ textAlign: 'right' }}>{viewOrderModal.deliveryAddress}<br />{viewOrderModal.taluka ? `${viewOrderModal.taluka}, ` : ''}{viewOrderModal.district}, {viewOrderModal.state} - {viewOrderModal.pincode}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748b' }}>Preferred Date:</span>
                        <strong>{viewOrderModal.preferredDeliveryDate ? new Date(viewOrderModal.preferredDeliveryDate).toLocaleDateString('en-IN') : 'As soon as possible'}</strong>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Receiver Info */}
              <div>
                <h4 style={{ margin: '0 0 10px 0', color: '#334155', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px' }}>Receiver Contact</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px', fontSize: '0.95rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>Name:</span>
                    <strong>{viewOrderModal.receiverName || viewOrderModal.buyerId?.name || 'Not provided'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>Mobile:</span>
                    <strong>{viewOrderModal.receiverMobile || viewOrderModal.buyerId?.mobileNumber || 'Not provided'}</strong>
                  </div>
                </div>
              </div>

              {/* Transportation Details (If assigned) */}
              {viewOrderModal.transportationDetails?.partnerName && (
                <div>
                  <h4 style={{ margin: '0 0 10px 0', color: '#334155', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px' }}>Assigned Transport</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px', fontSize: '0.95rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#64748b' }}>Partner/Company:</span>
                      <strong>{viewOrderModal.transportationDetails.partnerName}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#64748b' }}>Vehicle Number:</span>
                      <strong>{viewOrderModal.transportationDetails.vehicleNumber}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#64748b' }}>Driver Contact:</span>
                      <strong>{viewOrderModal.transportationDetails.driverContact}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#64748b' }}>Est. Delivery:</span>
                      <strong>{viewOrderModal.transportationDetails.estimatedDelivery ? new Date(viewOrderModal.transportationDetails.estimatedDelivery).toLocaleDateString('en-IN') : 'Pending'}</strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Special Instructions */}
              {viewOrderModal.specialInstructions && (
                <div>
                  <h4 style={{ margin: '0 0 10px 0', color: '#334155', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px' }}>Special Instructions</h4>
                  <p style={{ background: '#fffbeb', padding: '10px', borderRadius: '4px', border: '1px solid #fde68a', fontSize: '0.9rem', color: '#92400e', margin: 0 }}>
                    {viewOrderModal.specialInstructions}
                  </p>
                </div>
              )}
            </div>

            <div className="no-print" style={{ marginTop: '25px', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={() => window.print()} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                📥 Download Document
              </button>
              <button className="btn btn-outline" onClick={() => setViewOrderModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Stat Detail Modal for Society Overview Cards */}
      <SocietyStatDetailModal
        isOpen={!!activeStatModal}
        type={activeStatModal}
        queue={queue}
        orders={orders}
        overviewStats={overviewStats}
        pipelineStats={pipelineStats}
        cashFlowStats={cashFlowStats}
        onClose={() => setActiveStatModal(null)}
        onNavigateTab={(tab) => {
          setActiveStatModal(null);
          setActiveTab(tab);
        }}
      />

    </div>
  );
}
