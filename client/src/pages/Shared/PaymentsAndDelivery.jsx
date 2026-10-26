import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import './PaymentsAndDelivery.css';

export default function PaymentsAndDelivery() {
  const { user, socket } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successToast, setSuccessToast] = useState('');

  // Filters & Search
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [deliveryFilter, setDeliveryFilter] = useState('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [sortOption, setSortOption] = useState('newest');

  // Selected Order for Details View
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [openSections, setOpenSections] = useState({
    payment: false,
    delivery: false,
    transport: false
  });
  const toggleSection = (sectionKey) => {
    setOpenSections(prev => {
      const willOpen = !prev[sectionKey];
      if (willOpen) {
        setTimeout(() => {
          const el = document.getElementById(`pd-acc-${sectionKey}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }, 120);
      }
      return {
        ...prev,
        [sectionKey]: willOpen
      };
    });
  };
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [isModalFullscreen, setIsModalFullscreen] = useState(false);

  // Action Modals State
  const [modalType, setModalType] = useState(null); // 'buyer_pay', 'society_confirm_buyer', 'society_pay_farmer', 'farmer_confirm', 'dispatch', 'deliver', 'confirm_delivery', 'report_issue'
  const [modalData, setModalData] = useState({});
  const [submittingAction, setSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState('');

  // Prevent background scrolling when details modal or action dialog is open
  useEffect(() => {
    if (selectedOrder || modalType) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [selectedOrder, modalType]);

  // Close modals smoothly on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (modalType) {
          setModalType(null);
        } else if (selectedOrder) {
          closeOrderDetails();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedOrder, modalType]);

  // Fetch orders from the unified portal endpoint
  useEffect(() => {
    fetchOrders();
  }, [paymentFilter, deliveryFilter, orderStatusFilter, sortOption]);

  // Real-time socket synchronization
  useEffect(() => {
    if (!socket) return;

    const handleOrderUpdate = (updatedOrder) => {
      setOrders(prev => {
        const idx = prev.findIndex(o => o._id === updatedOrder._id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = updatedOrder;
          return next;
        }
        return [updatedOrder, ...prev];
      });

      // Update selected order if open
      setSelectedOrder(current => {
        if (current && current._id === updatedOrder._id) {
          return updatedOrder;
        }
        return current;
      });
    };

    socket.on('order_updated', handleOrderUpdate);
    socket.on('new_order', handleOrderUpdate);

    return () => {
      socket.off('order_updated', handleOrderUpdate);
      socket.off('new_order', handleOrderUpdate);
    };
  }, [socket]);

  // Auto-select order if query param ?orderId=... is present
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const orderIdParam = params.get('orderId');
    if (orderIdParam && orders.length > 0) {
      const match = orders.find(o => o._id === orderIdParam);
      if (match) {
        openOrderDetails(match._id);
      }
    }
  }, [location.search, orders]);

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (paymentFilter !== 'all') params.append('paymentStatus', paymentFilter);
      if (deliveryFilter !== 'all') params.append('deliveryStatus', deliveryFilter);
      if (orderStatusFilter !== 'all') params.append('orderStatus', orderStatusFilter);
      if (sortOption) params.append('sort', sortOption);

      const res = await axios.get(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/portal?${params.toString()}`,
        config
      );
      setOrders(res.data || []);
    } catch (err) {
      console.error('Failed to load orders', err);
      setError(err.response?.data?.message || err.message || 'Failed to fetch payments & delivery records');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchOrders();
  };

  const handleResetFilters = () => {
    setSearch('');
    setPaymentFilter('all');
    setDeliveryFilter('all');
    setOrderStatusFilter('all');
    setSortOption('newest');
    setTimeout(() => {
      fetchOrders();
    }, 50);
  };

  // Open detailed view with full populate
  const openOrderDetails = async (orderId) => {
    setDetailsLoading(true);
    setActionError('');
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/${orderId}/details`,
        config
      );
      setSelectedOrder(res.data.order);
      // default to first tab or preserve
    } catch (err) {
      console.error('Error fetching order details', err);
      const errMsg = err.response?.data?.message || 'Access denied: You are not authorized to view this transaction.';
      setError(errMsg);
      setTimeout(() => setError(''), 6000);
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeOrderDetails = () => {
    setSelectedOrder(null);
    setModalType(null);
    setActionError('');
    setIsModalFullscreen(false);
  };

  // Helpers to check user permissions for specific actions
  const getParticipantRoles = (order) => {
    if (!order) return {};
    const userId = user?._id?.toString() || '';
    const buyerId = (order.buyerId?._id || order.buyerId || '').toString();
    const societyId = (order.societyId?._id || order.societyId || '').toString();
    const farmerId = (
      order.farmerUserId?._id ||
      order.farmerUserId ||
      order.cropListingId?.userId?._id ||
      order.cropListingId?.userId ||
      order.cropListingId?.farmerId?._id ||
      order.cropListingId?.farmerId ||
      ''
    ).toString();

    return {
      isBuyer: user?.role === 'buyer' || user?.role === 'industry' || userId === buyerId,
      isSociety: user?.role === 'society' || userId === societyId,
      isFarmer: user?.role === 'farmer' || userId === farmerId,
      isAdmin: user?.role === 'admin'
    };
  };

  // Status Formatter Helpers
  const formatPaymentStatus = (order) => {
    const p = order?.paymentDetails || {};
    const bStatus = p.buyerToSocietyStatus || 'pending';
    const sStatus = p.societyToFarmerStatus || 'pending';

    const buyerLegDone = bStatus === 'received';
    const farmerLegDone = sStatus === 'received';
    const isFullyDone = (buyerLegDone && farmerLegDone) || p.overallPaymentStatus === 'completed' || order?.status === 'completed';

    if (isFullyDone) {
      return { 
        isDone: true,
        buyerLegDone: true,
        farmerLegDone: true,
        label: 'Both Payments Done (Farmer Paid)', 
        className: 'status-badge-completed', 
        icon: '✅' 
      };
    }

    if (sStatus === 'sent') {
      return { 
        isDone: false,
        buyerLegDone: true,
        farmerLegDone: false,
        label: 'Disbursed to Farmer (Awaiting Confirmation)', 
        className: 'status-badge-warning', 
        icon: '📤' 
      };
    }

    if (buyerLegDone) {
      return { 
        isDone: false,
        buyerLegDone: true,
        farmerLegDone: false,
        label: 'Buyer Paid Society (Pending Farmer Payout)', 
        className: 'status-badge-warning', 
        icon: '⏳' 
      };
    }

    if (bStatus === 'sent') {
      return { 
        isDone: false,
        buyerLegDone: false,
        farmerLegDone: false,
        label: 'Buyer Sent (Society Confirm Pending)', 
        className: 'status-badge-warning', 
        icon: '📤' 
      };
    }

    return { 
      isDone: false,
      buyerLegDone: false,
      farmerLegDone: false,
      label: 'Payment Pending Initiation', 
      className: 'status-badge-pending', 
      icon: '⏳' 
    };
  };

  const formatDeliveryStatus = (order) => {
    const dStatus = order?.deliveryDetails?.deliveryStatus || order?.status;
    const isDone = ['delivery_confirmed', 'delivered'].includes(dStatus);
    if (isDone) {
      return { 
        isDone: true,
        label: dStatus === 'delivery_confirmed' ? 'Delivery Confirmed' : 'Delivered', 
        className: 'status-badge-completed', 
        icon: '✅' 
      };
    }
    switch (dStatus) {
      case 'in_transit':
        return { 
          isDone: false,
          label: 'In Transit', 
          className: 'status-badge-transit', 
          icon: '🚚' 
        };
      case 'ready_for_pickup':
        return { 
          isDone: false,
          label: 'Ready for Pickup', 
          className: 'status-badge-info', 
          icon: '📋' 
        };
      case 'issue_reported':
        return { 
          isDone: false,
          label: 'Issue Reported', 
          className: 'status-badge-danger', 
          icon: '⚠️' 
        };
      case 'awaiting_dispatch':
      case 'placed':
      default:
        return { 
          isDone: false,
          label: 'Awaiting Dispatch', 
          className: 'status-badge-pending', 
          icon: '⏳' 
        };
    }
  };

  const formatTransportStatus = (order) => {
    const dStatus = order?.deliveryDetails?.deliveryStatus || order?.status;
    const vehicleNo = order.transportationDetails?.vehicleNumber || order.deliveryDetails?.shippingRef;
    const isDelivered = ['delivery_confirmed', 'delivered'].includes(dStatus);

    if (isDelivered) {
      return {
        isDone: true,
        label: vehicleNo ? `Delivered (${vehicleNo})` : 'Delivered',
        className: 'status-badge-completed',
        icon: '✅'
      };
    }
    if (dStatus === 'in_transit') {
      return {
        isDone: false,
        label: vehicleNo ? `In Transit (${vehicleNo})` : 'In Transit',
        className: 'status-badge-transit',
        icon: '🚚'
      };
    }
    if (vehicleNo) {
      return {
        isDone: false,
        label: `Vehicle: ${vehicleNo}`,
        className: 'status-badge-info',
        icon: '🚛'
      };
    }
    return {
      isDone: false,
      label: 'Logistics Pending',
      className: 'status-badge-pending',
      icon: '⏳'
    };
  };

  const formatOverallOrderStatus = (order) => {
    const p = order?.paymentDetails || {};
    const d = order?.deliveryDetails || {};
    const isPaymentDone = p.buyerToSocietyStatus === 'received' || p.overallPaymentStatus === 'completed' || order?.status === 'completed';
    const isDeliveryDone = ['delivery_confirmed', 'delivered'].includes(d.deliveryStatus) || order?.status === 'delivered' || order?.status === 'completed';

    if (order?.status === 'completed' || (isPaymentDone && isDeliveryDone)) {
      return { label: 'Completed', className: 'badge-completed', reason: 'Order settled and confirmed by all parties.' };
    }
    if (d.deliveryStatus === 'issue_reported') {
      return { label: 'Issue Reported', className: 'badge-danger', reason: 'A delivery or payment issue is awaiting resolution.' };
    }
    if (p.buyerToSocietyStatus !== 'received') {
      if (p.buyerToSocietyStatus === 'sent') {
        return { label: 'In Progress', className: 'badge-progress', reason: 'Waiting for society to verify and confirm receipt of buyer payment.' };
      }
      return { label: 'Awaiting Buyer Payment', className: 'badge-pending', reason: 'Waiting for buyer to initiate and send payment.' };
    }
    if (!['in_transit', 'delivered', 'delivery_confirmed'].includes(d.deliveryStatus)) {
      return { label: 'Awaiting Dispatch', className: 'badge-pending', reason: 'Crop is awaiting pickup and dispatch by the society.' };
    }
    if (d.deliveryStatus === 'in_transit') {
      return { label: 'Delivery In Progress', className: 'badge-transit', reason: 'Shipment is currently in transit to buyer destination.' };
    }
    if (d.deliveryStatus === 'delivered' && d.deliveryStatus !== 'delivery_confirmed') {
      return { label: 'Awaiting Delivery Confirmation', className: 'badge-progress', reason: 'Shipment arrived at destination; awaiting buyer confirmation.' };
    }
    return { label: 'In Progress', className: 'badge-progress', reason: 'Transaction progressing through milestones.' };
  };

  // Perform Authorized Action
  const handleExecuteAction = async (e) => {
    e.preventDefault();
    setSubmittingAction(true);
    setActionError('');

    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      let endpoint = '';
      let payload = { ...modalData };

      switch (modalType) {
        case 'buyer_pay': {
          const isOnline = modalData.paymentMode === 'online' || !modalData.paymentMode;
          const ref = isOnline
            ? (modalData.paymentRef?.trim() || `UPI-${Date.now().toString().slice(-8)}`)
            : (modalData.cashVoucher?.trim() || `CR-B2S-${(selectedOrder?._id || '').slice(-6).toUpperCase()}`);
          payload = {
            ...modalData,
            paymentMode: isOnline ? 'online' : 'cash',
            paymentRef: ref,
            cashVoucher: ref
          };
          endpoint = `/orders/${selectedOrder._id}/payment/buyer-send`;
          break;
        }
        case 'society_confirm_buyer':
          endpoint = `/orders/${selectedOrder._id}/payment/society-confirm-receipt`;
          break;
        case 'society_pay_farmer': {
          const isOnline = modalData.paymentMode === 'online' || !modalData.paymentMode;
          const ref = isOnline
            ? (modalData.paymentRef?.trim() || `DBT-${Date.now().toString().slice(-8)}`)
            : (modalData.cashVoucher?.trim() || `CR-S2F-${(selectedOrder?._id || '').slice(-6).toUpperCase()}`);
          payload = {
            ...modalData,
            paymentMode: isOnline ? 'online' : 'cash',
            paymentRef: ref,
            cashVoucher: ref
          };
          endpoint = `/orders/${selectedOrder._id}/payment/society-pay-farmer`;
          break;
        }
        case 'farmer_confirm':
          endpoint = `/orders/${selectedOrder._id}/payment/farmer-confirm-receipt`;
          break;
        case 'dispatch':
          endpoint = `/orders/${selectedOrder._id}/delivery/dispatch`;
          break;
        case 'deliver':
          endpoint = `/orders/${selectedOrder._id}/delivery/deliver`;
          break;
        case 'confirm_delivery':
          endpoint = `/orders/${selectedOrder._id}/delivery/confirm`;
          break;
        case 'report_issue':
          if (!modalData.description?.trim()) throw new Error('Please describe the issue or problem encountered');
          endpoint = `/orders/${selectedOrder._id}/delivery/report-issue`;
          break;
        default:
          throw new Error('Unknown action');
      }

      const res = await axios.put(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}${endpoint}`,
        payload,
        config
      );

      // Refresh data
      setSelectedOrder(res.data);
      setOrders(prev => prev.map(o => o._id === res.data._id ? res.data : o));
      setModalType(null);
      setModalData({});
      setSuccessToast('Transaction status successfully updated!');
      setTimeout(() => setSuccessToast(''), 4000);
    } catch (err) {
      console.error(err);
      setActionError(err.response?.data?.message || err.message || 'Action failed');
    } finally {
      setSubmittingAction(false);
    }
  };

  // Copy helper
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setSuccessToast(`Copied #${text.slice(-6).toUpperCase()} to clipboard!`);
    setTimeout(() => setSuccessToast(''), 3000);
  };

  // Counters
  const totalOrders = orders.length;
  const inTransitCount = orders.filter(o => o.deliveryDetails?.deliveryStatus === 'in_transit' || o.status === 'in_transit').length;
  const pendingPaymentCount = orders.filter(o => o.paymentDetails?.overallPaymentStatus !== 'completed').length;
  const completedCount = orders.filter(o => formatOverallOrderStatus(o).label === 'Completed').length;

  return (
    <div className="payments-delivery-container animate-fade-in">
      {/* Toast */}
      {successToast && (
        <div className="pd-toast">
          <span>✨</span> {successToast}
        </div>
      )}

      {/* Page Header */}
      <div className="pd-page-header">
        <div className="pd-header-title">
          <div className="pd-title-icon">🚚</div>
          <div>
            <h1>Payments & Delivery Central</h1>
            <p className="pd-subtitle">
              Transparent, end-to-end crop tracking and dual-leg payment verification for Farmers, Societies, and Buyers.
            </p>
          </div>
        </div>
        <div className="pd-role-tag">
          <span className="role-indicator-dot"></span>
          <span>Logged in as: <strong style={{ textTransform: 'capitalize' }}>{user?.role}</strong> ({user?.name || user?.companyName})</span>
        </div>
      </div>

      {/* Metric Cards Banner */}
      <div className="pd-stats-grid">
        <div className="pd-stat-card">
          <div className="pd-stat-icon stat-icon-blue">📦</div>
          <div className="pd-stat-info">
            <span className="pd-stat-value">{totalOrders}</span>
            <span className="pd-stat-label">Accessible Orders</span>
          </div>
        </div>

        <div className="pd-stat-card">
          <div className="pd-stat-icon stat-icon-amber">🚛</div>
          <div className="pd-stat-info">
            <span className="pd-stat-value">{inTransitCount}</span>
            <span className="pd-stat-label">Produce In Transit</span>
          </div>
        </div>

        <div className="pd-stat-card">
          <div className="pd-stat-icon stat-icon-purple">💳</div>
          <div className="pd-stat-info">
            <span className="pd-stat-value">{pendingPaymentCount}</span>
            <span className="pd-stat-label">Payments In Progress</span>
          </div>
        </div>

        <div className="pd-stat-card">
          <div className="pd-stat-icon stat-icon-green">🎉</div>
          <div className="pd-stat-info">
            <span className="pd-stat-value">{completedCount}</span>
            <span className="pd-stat-label">Fully Settled Deals</span>
          </div>
        </div>
      </div>

      {/* Control Bar: Search & Filters */}
      <div className="pd-controls-card">
        <form onSubmit={handleSearchSubmit} className="pd-search-form">
          <div className="pd-search-input-wrap">
            <span className="pd-search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search by crop name, order ID, farmer, buyer, or society..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pd-search-input"
            />
            {search && (
              <button type="button" className="pd-search-clear" onClick={() => { setSearch(''); fetchOrders(); }}>
                ✕
              </button>
            )}
          </div>
          <button type="submit" className="pd-btn pd-btn-primary">
            Search
          </button>
        </form>

        <div className="pd-filters-row">
          <div className="pd-filter-item">
            <label>Payment Stage</label>
            <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
              <option value="all">All Payment Statuses</option>
              <option value="pending">Pending Payment</option>
              <option value="in_progress">In Progress (Sent/Unconfirmed)</option>
              <option value="completed">Fully Completed</option>
            </select>
          </div>

          <div className="pd-filter-item">
            <label>Crop Delivery</label>
            <select value={deliveryFilter} onChange={(e) => setDeliveryFilter(e.target.value)}>
              <option value="all">All Delivery Statuses</option>
              <option value="awaiting_dispatch">Awaiting Dispatch</option>
              <option value="ready_for_pickup">Ready for Pickup</option>
              <option value="in_transit">In Transit</option>
              <option value="delivered">Delivered at Location</option>
              <option value="delivery_confirmed">Delivery Confirmed</option>
              <option value="issue_reported">Issue Reported</option>
            </select>
          </div>

          <div className="pd-filter-item">
            <label>Overall Status</label>
            <select value={orderStatusFilter} onChange={(e) => setOrderStatusFilter(e.target.value)}>
              <option value="all">All Order Statuses</option>
              <option value="placed">Placed / In Progress</option>
              <option value="in_transit">In Transit</option>
              <option value="delivered">Delivered</option>
              <option value="completed">Completed</option>
              <option value="issue_reported">Issue Reported</option>
            </select>
          </div>

          <div className="pd-filter-item">
            <label>Sort By</label>
            <select value={sortOption} onChange={(e) => setSortOption(e.target.value)}>
              <option value="newest">Order Date (Newest first)</option>
              <option value="oldest">Order Date (Oldest first)</option>
              <option value="updated">Recently Updated</option>
            </select>
          </div>

          <div className="pd-filter-reset">
            <button type="button" className="pd-btn pd-btn-outline" onClick={handleResetFilters}>
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Orders List View */}
      {loading ? (
        <div className="pd-loading-state">
          <div className="pd-spinner"></div>
          <p>Loading authorized payment and delivery records...</p>
        </div>
      ) : error ? (
        <div className="pd-error-banner">
          <span className="pd-error-icon">⚠️</span>
          <div>
            <h4>Unable to load records</h4>
            <p>{error}</p>
          </div>
          <button className="pd-btn pd-btn-sm pd-btn-outline" onClick={fetchOrders}>Retry</button>
        </div>
      ) : orders.length === 0 ? (
        <div className="pd-empty-card">
          <div className="pd-empty-icon">🌾</div>
          <h3>No crop orders found</h3>
          <p>
            {search || paymentFilter !== 'all' || deliveryFilter !== 'all' || orderStatusFilter !== 'all'
              ? 'No transactions matched your active filter criteria. Try clearing your search or filters.'
              : 'When a crop order is placed between a buyer, society, and supplying farmer, it will appear here with full transparent payment and delivery status.'}
          </p>
          {(search || paymentFilter !== 'all' || deliveryFilter !== 'all' || orderStatusFilter !== 'all') && (
            <button className="pd-btn pd-btn-primary" onClick={handleResetFilters}>
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="pd-orders-grid">
          {orders.map(order => {
            const paymentStatus = formatPaymentStatus(order);
            const deliveryStatus = formatDeliveryStatus(order);
            const transportStatus = formatTransportStatus(order);
            const overall = formatOverallOrderStatus(order);
            const crop = order.cropListingId || {};
            const cropThumbnail = crop.images?.[0] || '';
            const farmerName = crop.farmerId?.fullName || order.farmerUserId?.name || 'Supplying Farmer';
            const buyerName = order.buyerId?.name || order.buyerId?.companyName || 'Registered Buyer';
            const societyName = order.societyId?.companyName || order.societyId?.name || 'Handling Society';
            const shortId = (order._id || '').slice(-6).toUpperCase();

            return (
              <div key={order._id} className="pd-order-card">
                {/* Order Top Ribbon */}
                <div className="pd-card-header">
                  <div className="pd-card-id-block">
                    <span className="pd-id-badge">Order #{shortId}</span>
                    <button
                      className="pd-copy-btn"
                      title="Copy full Order ID"
                      onClick={() => copyToClipboard(order._id)}
                    >
                      📋
                    </button>
                    <span className="pd-order-date">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>

                  <div className="pd-card-badges">
                    <span className={`pd-overall-badge ${overall.className}`}>
                      {overall.label}
                    </span>
                  </div>
                </div>

                {/* Main Card Content */}
                <div className="pd-card-body">
                  {/* Crop Thumbnail & Details */}
                  <div className="pd-crop-snippet">
                    <div className="pd-crop-thumb-wrap">
                      {cropThumbnail ? (
                        <img src={cropThumbnail} alt={crop.cropName || 'Crop'} className="pd-crop-thumb-img" />
                      ) : (
                        <div className="pd-crop-thumb-placeholder">🌱</div>
                      )}
                    </div>
                    <div className="pd-crop-meta">
                      <h3 className="pd-crop-title">{crop.cropName || 'Agricultural Produce'}</h3>
                      <div className="pd-crop-tags">
                        {crop.cropVariety && <span className="pd-meta-pill">Variety: {crop.cropVariety}</span>}
                        {crop.qualityGrade && <span className="pd-meta-pill grade-pill">Grade {crop.qualityGrade}</span>}
                        <span className="pd-meta-pill qty-pill">
                          📦 {order.quantity} {order.unit || crop.unit || 'Kg'}
                        </span>
                      </div>
                      <div className="pd-price-row">
                        <span className="pd-price-label">Agreed Value:</span>
                        <span className="pd-price-val">₹{order.totalPrice?.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>

                  {/* 3 Authorized Participants Row */}
                  <div className="pd-participants-tray">
                    <div className="pd-tray-item">
                      <span className="pd-tray-icon">👨‍🌾</span>
                      <div className="pd-tray-text">
                        <small>Farmer</small>
                        <span>{farmerName}</span>
                      </div>
                    </div>
                    <div className="pd-tray-connector">➔</div>
                    <div className="pd-tray-item">
                      <span className="pd-tray-icon">🏢</span>
                      <div className="pd-tray-text">
                        <small>Society</small>
                        <span>{societyName}</span>
                      </div>
                    </div>
                    <div className="pd-tray-connector">➔</div>
                    <div className="pd-tray-item">
                      <span className="pd-tray-icon">💼</span>
                      <div className="pd-tray-text">
                        <small>Buyer</small>
                        <span>{buyerName}</span>
                      </div>
                    </div>
                  </div>

                  {/* Status Dual Cards with explicit Done / Not Done indicator */}
                  <div className="pd-status-dual-strip">
                    <div className="pd-status-pill-item">
                      <small className="pd-status-strip-title">Payment Progress</small>
                      <div className={`pd-mini-status-badge ${paymentStatus.isDone ? 'pd-badge-done' : 'pd-badge-not-done'}`}>
                        <span className="pd-done-state">
                          {paymentStatus.isDone ? '✅ Done' : '⏳ Not Done'}
                        </span>
                        <span className="pd-done-sep">•</span>
                        <span className="pd-done-detail">{paymentStatus.label}</span>
                      </div>
                      <div className="pd-legs-micro-strip">
                        <span className={paymentStatus.buyerLegDone ? 'micro-leg-done' : 'micro-leg-wait'}>
                          Buyer ➔ Society: {paymentStatus.buyerLegDone ? '✓ Paid' : '⏳ Pending'}
                        </span>
                        <span className="micro-leg-sep">|</span>
                        <span className={paymentStatus.farmerLegDone ? 'micro-leg-done' : 'micro-leg-wait'}>
                          Society ➔ Farmer: {paymentStatus.farmerLegDone ? '✓ Paid' : '⏳ Pending'}
                        </span>
                      </div>
                    </div>

                    <div className="pd-status-pill-item">
                      <small className="pd-status-strip-title">Crop Delivery</small>
                      <div className={`pd-mini-status-badge ${deliveryStatus.isDone ? 'pd-badge-done' : 'pd-badge-not-done'}`}>
                        <span className="pd-done-state">
                          {deliveryStatus.isDone ? '✅ Done' : '⏳ Not Done'}
                        </span>
                        <span className="pd-done-sep">•</span>
                        <span className="pd-done-detail">{deliveryStatus.label}</span>
                      </div>
                    </div>

                    <div className="pd-status-pill-item">
                      <small className="pd-status-strip-title">Transportation</small>
                      <div className={`pd-mini-status-badge ${transportStatus.isDone ? 'pd-badge-done' : 'pd-badge-not-done'}`}>
                        <span className="pd-done-state">
                          {transportStatus.isDone ? '✅ Done' : '⏳ Not Done'}
                        </span>
                        <span className="pd-done-sep">•</span>
                        <span className="pd-done-detail">{transportStatus.label}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="pd-card-footer">
                  <div className="pd-status-reason-text">
                    <span>ℹ️</span> {overall.reason}
                  </div>
                  <button
                    className="pd-btn pd-btn-primary pd-btn-view"
                    onClick={() => openOrderDetails(order._id)}
                  >
                    View Order Details ➔
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* ORDER DETAILS MODAL / PANEL WITH 3 CLEARLY ORGANIZED TABS                 */}
      {/* ========================================================================= */}
      {selectedOrder && createPortal(
        <div className="pd-modal-overlay" onClick={closeOrderDetails}>
          <div className={`pd-details-modal animate-scale-up ${isModalFullscreen ? 'pd-details-modal-fullscreen' : ''}`} onClick={e => e.stopPropagation()}>
            {detailsLoading ? (
              <div className="pd-loading-state" style={{ minHeight: '350px' }}>
                <div className="pd-spinner"></div>
                <p>Loading full transaction and delivery history...</p>
              </div>
            ) : (
              <>
                {/* Modal Top Header */}
                <div className="pd-modal-header">
                  <div className="pd-header-meta">
                    <div className="pd-id-row">
                      <span className="pd-detail-id">Order #{selectedOrder._id.slice(-6).toUpperCase()}</span>
                      <button
                        className="pd-copy-btn"
                        title="Copy full Order ID"
                        onClick={() => copyToClipboard(selectedOrder._id)}
                      >
                        📋 Copy ID
                      </button>
                      <span className="pd-modal-date">
                        Placed on {new Date(selectedOrder.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                        })}
                      </span>
                    </div>
                    <h2 className="pd-detail-crop-title">
                      {selectedOrder.cropListingId?.cropName || 'Agricultural Produce'}
                      {selectedOrder.cropListingId?.qualityGrade && (
                        <span className="pd-modal-grade-pill">Grade {selectedOrder.cropListingId.qualityGrade}</span>
                      )}
                    </h2>
                  </div>

                  <div className="pd-header-controls">
                    <button
                      type="button"
                      className="pd-fullscreen-btn"
                      onClick={() => setIsModalFullscreen(!isModalFullscreen)}
                      title={isModalFullscreen ? 'Restore Normal View' : 'Maximize to Fullscreen'}
                    >
                      {isModalFullscreen ? '🗗 Standard Size' : '⛶ Fullscreen View'}
                    </button>
                    <button className="pd-close-btn" onClick={closeOrderDetails} title="Close (Esc)">&times;</button>
                  </div>
                </div>

                {/* Top Summary Executive Banner */}
                <div className="pd-order-summary-banner">
                  <div className="pd-summary-metrics-row">
                    <div className="pd-metric-tile">
                      <span className="pd-metric-label">Total Quantity</span>
                      <span className="pd-metric-val">📦 {selectedOrder.quantity} {selectedOrder.unit || selectedOrder.cropListingId?.unit || 'Kg'}</span>
                    </div>

                    <div className="pd-metric-tile pd-metric-highlight">
                      <span className="pd-metric-label">Total Value</span>
                      <span className="pd-metric-val val-currency">₹{selectedOrder.totalPrice?.toLocaleString('en-IN')}</span>
                    </div>

                    <div className="pd-metric-tile">
                      <span className="pd-metric-label">Unit Rate</span>
                      <span className="pd-metric-val">
                        ₹{Math.round((selectedOrder.totalPrice || 0) / (selectedOrder.quantity || 1))?.toLocaleString('en-IN')}/{selectedOrder.unit || 'Kg'}
                      </span>
                    </div>

                    <div className="pd-metric-tile">
                      <span className="pd-metric-label">Quality Grade</span>
                      <span className="pd-metric-val">
                        <span className="grade-pill-prominent">
                          Grade {selectedOrder.cropListingId?.qualityGrade || 'A'}
                        </span>
                      </span>
                    </div>

                    <div className="pd-metric-tile">
                      <span className="pd-metric-label">Current Status</span>
                      <span className={`pd-overall-badge ${formatOverallOrderStatus(selectedOrder).className}`}>
                        {formatOverallOrderStatus(selectedOrder).label}
                      </span>
                    </div>
                  </div>

                  {/* 3-Party Transaction Chain Flow */}
                  <div className="pd-summary-parties-flow">
                    <div className="pd-flow-party">
                      <span className="pd-flow-role">Supplying Farmer</span>
                      <span className="pd-flow-name">
                        👨‍🌾 {selectedOrder.cropListingId?.farmerId?.fullName || selectedOrder.farmerUserId?.name || 'Verified Farmer'}
                        {selectedOrder.cropListingId?.farmerId?.district && (
                          <span className="pd-flow-sub">({selectedOrder.cropListingId.farmerId.district})</span>
                        )}
                      </span>
                    </div>

                    <span className="pd-flow-arrow">➔</span>

                    <div className="pd-flow-party">
                      <span className="pd-flow-role">Cooperative Society</span>
                      <span className="pd-flow-name">
                        🏛️ {selectedOrder.societyId?.companyName || selectedOrder.societyId?.name || 'Agricultural Society'}
                      </span>
                    </div>

                    <span className="pd-flow-arrow">➔</span>

                    <div className="pd-flow-party">
                      <span className="pd-flow-role">Purchasing Buyer</span>
                      <span className="pd-flow-name">
                        💼 {selectedOrder.buyerId?.name || selectedOrder.buyerId?.companyName || 'Registered Buyer'}
                      </span>
                    </div>
                  </div>

                  {/* Pending explanation reason */}
                  {formatOverallOrderStatus(selectedOrder).reason && (
                    <div className="pd-summary-reason-callout">
                      <span className="pd-reason-icon">📌</span>
                      <span>
                        <strong>Progress Check:</strong> {formatOverallOrderStatus(selectedOrder).reason}
                      </span>
                    </div>
                  )}
                </div>

                {/* Click-to-Expand Accordion Sections (Click to show, closed otherwise) */}
                <div className="pd-accordions-container">

                  {/* ========================================================================= */}
                  {/* SECTION 1: 💳 1. PAYMENT DETAILS                                          */}
                  {/* ========================================================================= */}
                  <div id="pd-acc-payment" className={`pd-accordion-card ${openSections.payment ? 'pd-acc-open' : 'pd-acc-closed'}`}>
                    <button
                      type="button"
                      className="pd-accordion-trigger"
                      onClick={() => toggleSection('payment')}
                    >
                      <div className="pd-acc-title-group">
                        <span className="pd-acc-icon">💳</span>
                        <div>
                          <h3>1. Payment Details</h3>
                          <span className="pd-acc-subtitle">Dual-Leg Transparent Settlement (Buyer ➔ Society ➔ Farmer)</span>
                        </div>
                      </div>
                      <div className="pd-acc-meta-group">
                        <span className={`pd-tab-badge ${formatPaymentStatus(selectedOrder).isDone ? 'pd-badge-done' : 'pd-badge-not-done'}`}>
                          {formatPaymentStatus(selectedOrder).isDone ? '✅ Done' : '⏳ Not Done'}
                        </span>
                        <span className="pd-acc-toggle-pill">
                          {openSections.payment ? '▲ Collapse' : '▼ View Details'}
                        </span>
                      </div>
                    </button>

                    {openSections.payment && (
                      <div className="pd-accordion-content animate-fade-in">
                        <div className="pd-section-compact-grid">
                          {/* Leg 1: Buyer to Society */}
                          <div className="pd-compact-card">
                            <div className="pd-compact-card-header">
                              <span className="pd-compact-card-title">
                                <span>💳</span> Leg 1: Buyer ➔ Society
                              </span>
                              <span className={`pd-tab-badge ${selectedOrder.paymentDetails?.buyerToSocietyStatus === 'received' ? 'pd-badge-done' : 'pd-badge-not-done'}`}>
                                {selectedOrder.paymentDetails?.buyerToSocietyStatus === 'received'
                                  ? 'Done (Received)'
                                  : selectedOrder.paymentDetails?.buyerToSocietyStatus === 'sent'
                                  ? 'Sent (Pending Verification)'
                                  : 'Not Done (Pending)'}
                              </span>
                            </div>

                            <div className="pd-compact-fields">
                              <div className="pd-compact-field">
                                <span className="pd-c-label">Amount Payable</span>
                                <span className="pd-c-val currency">₹{selectedOrder.totalPrice?.toLocaleString('en-IN')}</span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Payment Mode</span>
                                <span className="pd-c-val">
                                  {selectedOrder.paymentDetails?.buyerPaymentMode === 'cash' ? '💵 Physical Cash' : '⚡ Online (UPI / Bank)'}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Reference / UTR / PIN</span>
                                <span className="pd-c-val font-mono">
                                  {selectedOrder.paymentDetails?.buyerPaymentRef || selectedOrder.paymentDetails?.buyerCashVoucher || 'Pending'}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Payment Sent Date</span>
                                <span className="pd-c-val">
                                  {selectedOrder.paymentDetails?.buyerPaymentSentAt
                                    ? new Date(selectedOrder.paymentDetails.buyerPaymentSentAt).toLocaleDateString('en-IN')
                                    : 'Not recorded yet'}
                                </span>
                              </div>

                              <div className="pd-compact-field field-full">
                                <span className="pd-c-label">Society Confirmation</span>
                                <span className="pd-c-val">
                                  {selectedOrder.paymentDetails?.buyerToSocietyConfirmedAt
                                    ? `Confirmed on ${new Date(selectedOrder.paymentDetails.buyerToSocietyConfirmedAt).toLocaleString('en-IN')}`
                                    : 'Pending receipt verification'}
                                </span>
                              </div>
                            </div>

                            {/* Leg 1 Action Controls */}
                            {getParticipantRoles(selectedOrder).isBuyer && selectedOrder.paymentDetails?.buyerToSocietyStatus !== 'received' && selectedOrder.paymentDetails?.buyerToSocietyStatus !== 'sent' && (
                              <button
                                className="pd-btn pd-btn-primary"
                                style={{ marginTop: '8px' }}
                                onClick={() => {
                                  setModalType('buyer_pay');
                                  setModalData({
                                    paymentMode: 'online',
                                    paymentRef: `UTR-${Math.floor(1000000000 + Math.random() * 9000000000)}`,
                                    cashVoucher: `CR-B2S-${(selectedOrder._id || '').slice(-6).toUpperCase()}`,
                                    notes: `Payment for Order #${selectedOrder._id.slice(-6).toUpperCase()}`
                                  });
                                }}
                              >
                                💸 Record / Send Payment to Society
                              </button>
                            )}

                            {getParticipantRoles(selectedOrder).isSociety && selectedOrder.paymentDetails?.buyerToSocietyStatus === 'sent' && selectedOrder.paymentDetails?.buyerPaymentMode === 'cash' && (
                              <button
                                className="pd-btn pd-btn-success"
                                style={{ marginTop: '8px' }}
                                onClick={() => {
                                  setModalType('society_confirm_buyer');
                                  setModalData({ notes: 'Physical cash verified and accepted at society counter.' });
                                }}
                              >
                                ✅ Confirm Physical Cash Received in Hand
                              </button>
                            )}
                          </div>

                          {/* Leg 2: Society to Farmer */}
                          <div className="pd-compact-card">
                            <div className="pd-compact-card-header">
                              <span className="pd-compact-card-title">
                                <span>🌾</span> Leg 2: Society ➔ Supplying Farmer
                              </span>
                              <span className={`pd-tab-badge ${selectedOrder.paymentDetails?.societyToFarmerStatus === 'received' ? 'pd-badge-done' : 'pd-badge-not-done'}`}>
                                {selectedOrder.paymentDetails?.societyToFarmerStatus === 'received'
                                  ? 'Done (Confirmed by Farmer)'
                                  : selectedOrder.paymentDetails?.societyToFarmerStatus === 'sent'
                                  ? 'Disbursed (Awaiting Confirmation)'
                                  : 'Not Done (Pending)'}
                              </span>
                            </div>

                            <div className="pd-compact-fields">
                              <div className="pd-compact-field">
                                <span className="pd-c-label">Supplying Farmer</span>
                                <span className="pd-c-val font-bold">
                                  {selectedOrder.cropListingId?.farmerId?.fullName || selectedOrder.farmerUserId?.name || 'Verified Farmer'}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Disbursement Value</span>
                                <span className="pd-c-val currency">₹{selectedOrder.totalPrice?.toLocaleString('en-IN')}</span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Payout Mode</span>
                                <span className="pd-c-val">
                                  {selectedOrder.paymentDetails?.farmerPaymentMode === 'cash' ? '💵 Mandi Cash Voucher' : '⚡ Online (Direct DBT Bank)'}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Transfer Ref / Voucher</span>
                                <span className="pd-c-val font-mono">
                                  {selectedOrder.paymentDetails?.farmerPaymentRef || selectedOrder.paymentDetails?.farmerCashVoucher || 'Pending'}
                                </span>
                              </div>

                              <div className="pd-compact-field field-full">
                                <span className="pd-c-label">Farmer Confirmation</span>
                                <span className="pd-c-val">
                                  {selectedOrder.paymentDetails?.farmerConfirmedAt
                                    ? `Verified on ${new Date(selectedOrder.paymentDetails.farmerConfirmedAt).toLocaleString('en-IN')}`
                                    : 'Awaiting farmer bank verification'}
                                </span>
                              </div>
                            </div>

                            {/* Leg 2 Action Controls */}
                            {getParticipantRoles(selectedOrder).isSociety && selectedOrder.paymentDetails?.buyerToSocietyStatus === 'received' && selectedOrder.paymentDetails?.societyToFarmerStatus !== 'sent' && selectedOrder.paymentDetails?.societyToFarmerStatus !== 'received' && (
                              <button
                                className="pd-btn pd-btn-primary"
                                style={{ marginTop: '8px' }}
                                onClick={() => {
                                  setModalType('society_pay_farmer');
                                  setModalData({
                                    paymentMode: 'online',
                                    paymentRef: `DBT-${Math.floor(1000000000 + Math.random() * 9000000000)}`,
                                    cashVoucher: `CR-S2F-${(selectedOrder._id || '').slice(-6).toUpperCase()}`,
                                    notes: `Procurement disbursement for ${selectedOrder.cropListingId?.cropName || 'crop'}`
                                  });
                                }}
                              >
                                🌾 Disburse Payment to Farmer
                              </button>
                            )}

                            {getParticipantRoles(selectedOrder).isFarmer && selectedOrder.paymentDetails?.societyToFarmerStatus === 'sent' && selectedOrder.paymentDetails?.farmerPaymentMode === 'cash' && (
                              <button
                                className="pd-btn pd-btn-success"
                                style={{ marginTop: '8px' }}
                                onClick={() => {
                                  setModalType('farmer_confirm');
                                  setModalData({ notes: 'Confirmed physical cash payment received in hand at Mandi counter.' });
                                }}
                              >
                                ✅ Confirm Cash Received in Hand
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* ========================================================================= */}
                  {/* SECTION 2: 📦 2. CROP & DELIVERY                                          */}
                  {/* ========================================================================= */}
                  <div id="pd-acc-delivery" className={`pd-accordion-card ${openSections.delivery ? 'pd-acc-open' : 'pd-acc-closed'}`}>
                    <button
                      type="button"
                      className="pd-accordion-trigger"
                      onClick={() => toggleSection('delivery')}
                    >
                      <div className="pd-acc-title-group">
                        <span className="pd-acc-icon">📦</span>
                        <div>
                          <h3>2. Crop & Delivery</h3>
                          <span className="pd-acc-subtitle">Crop Lot Specifications, Shipping Waybill & Delivery Milestones</span>
                        </div>
                      </div>
                      <div className="pd-acc-meta-group">
                        <span className={`pd-tab-badge ${formatDeliveryStatus(selectedOrder).isDone ? 'pd-badge-done' : 'pd-badge-not-done'}`}>
                          {formatDeliveryStatus(selectedOrder).isDone ? '✅ Done' : '⏳ Not Done'}
                        </span>
                        <span className="pd-acc-toggle-pill">
                          {openSections.delivery ? '▲ Collapse' : '▼ View Details'}
                        </span>
                      </div>
                    </button>

                    {openSections.delivery && (
                      <div className="pd-accordion-content animate-fade-in">
                        <div className="pd-section-compact-grid">
                          {/* Crop Specifications */}
                          <div className="pd-compact-card">
                            <div className="pd-compact-card-header">
                              <span className="pd-compact-card-title">
                                <span>🌾</span> Crop Lot Specifications
                              </span>
                              <span className="pd-tab-badge pd-badge-done">
                                Grade {selectedOrder.cropListingId?.qualityGrade || 'A'}
                              </span>
                            </div>

                            <div className="pd-compact-fields">
                              <div className="pd-compact-field">
                                <span className="pd-c-label">Crop Name & Variety</span>
                                <span className="pd-c-val font-bold">
                                  {selectedOrder.cropListingId?.cropName} {selectedOrder.cropListingId?.cropVariety ? `(${selectedOrder.cropListingId.cropVariety})` : ''}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Procured Quantity</span>
                                <span className="pd-c-val">
                                  {selectedOrder.quantity} {selectedOrder.unit || selectedOrder.cropListingId?.unit || 'Kg'}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Agreed Rate per Unit</span>
                                <span className="pd-c-val">
                                  ₹{selectedOrder.pricePerUnit || Math.round(selectedOrder.totalPrice / (selectedOrder.quantity || 1))} / {selectedOrder.unit || 'Kg'}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Total Commercial Value</span>
                                <span className="pd-c-val currency">₹{selectedOrder.totalPrice?.toLocaleString('en-IN')}</span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Supplying Farmer</span>
                                <span className="pd-c-val">
                                  {selectedOrder.cropListingId?.farmerId?.fullName || selectedOrder.farmerUserId?.name || 'Farmer'}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Origin District</span>
                                <span className="pd-c-val">
                                  {selectedOrder.cropListingId?.pickupLocation?.district || selectedOrder.cropListingId?.farmerId?.district || 'Maharashtra'}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Delivery Details */}
                          <div className="pd-compact-card">
                            <div className="pd-compact-card-header">
                              <span className="pd-compact-card-title">
                                <span>🚚</span> Logistics & Destination
                              </span>
                              <span className={`pd-tab-badge ${formatDeliveryStatus(selectedOrder).isDone ? 'pd-badge-done' : 'pd-badge-not-done'}`}>
                                {formatDeliveryStatus(selectedOrder).label}
                              </span>
                            </div>

                            <div className="pd-compact-fields">
                              <div className="pd-compact-field">
                                <span className="pd-c-label">Pickup Hub</span>
                                <span className="pd-c-val">
                                  {selectedOrder.societyId?.companyName || selectedOrder.societyId?.name || 'Agricultural Society Hub'}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Waybill Reference</span>
                                <span className="pd-c-val font-mono">
                                  {selectedOrder.deliveryDetails?.shippingRef || `LR-${selectedOrder._id.slice(-6).toUpperCase()}`}
                                </span>
                              </div>

                              <div className="pd-compact-field field-full">
                                <span className="pd-c-label">Final Destination Address</span>
                                <span className="pd-c-val">
                                  {selectedOrder.deliveryAddress
                                    ? `${selectedOrder.deliveryAddress.street || ''}, ${selectedOrder.deliveryAddress.city || ''}, ${selectedOrder.deliveryAddress.state || ''} (${selectedOrder.deliveryAddress.pincode || ''})`
                                    : selectedOrder.buyerId?.businessAddress || 'Buyer Processing Facility'}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Dispatch Date</span>
                                <span className="pd-c-val">
                                  {selectedOrder.deliveryDetails?.dispatchDate
                                    ? new Date(selectedOrder.deliveryDetails.dispatchDate).toLocaleDateString('en-IN')
                                    : 'Pending dispatch'}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Expected Arrival (ETA)</span>
                                <span className="pd-c-val">
                                  {selectedOrder.deliveryDetails?.expectedDeliveryDate
                                    ? new Date(selectedOrder.deliveryDetails.expectedDeliveryDate).toLocaleDateString('en-IN')
                                    : 'Upon dispatch'}
                                </span>
                              </div>
                            </div>

                            {/* Delivery Action Controls */}
                            {getParticipantRoles(selectedOrder).isSociety && !selectedOrder.deliveryDetails?.dispatchDate && (
                              <button
                                className="pd-btn pd-btn-primary"
                                style={{ marginTop: '8px' }}
                                onClick={() => {
                                  setModalType('dispatch');
                                  setModalData({
                                    shippingRef: `LR-${selectedOrder._id.slice(-6).toUpperCase()}`,
                                    partnerName: 'Krushi Dedicated Logistics',
                                    vehicleNumber: 'MH-12-AB-4502',
                                    driverName: 'Ramesh Patil',
                                    driverContact: '+91 98220 12345',
                                    estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                                    notes: 'Packed in clean jute gunny bags; loaded and secured in covered truck.'
                                  });
                                }}
                              >
                                🚛 Dispatch Produce & Record Pickup
                              </button>
                            )}

                            {getParticipantRoles(selectedOrder).isSociety && selectedOrder.deliveryDetails?.dispatchDate && selectedOrder.deliveryDetails?.deliveryStatus !== 'delivered' && selectedOrder.deliveryDetails?.deliveryStatus !== 'delivery_confirmed' && (
                              <button
                                className="pd-btn pd-btn-info"
                                style={{ marginTop: '8px' }}
                                onClick={() => {
                                  setModalType('deliver');
                                  setModalData({
                                    actualDeliveryDate: new Date().toISOString().split('T')[0],
                                    notes: 'Truck arrived at buyer facility and unloading completed.'
                                  });
                                }}
                              >
                                📍 Mark Delivered at Destination
                              </button>
                            )}

                            {getParticipantRoles(selectedOrder).isBuyer && selectedOrder.deliveryDetails?.deliveryStatus === 'delivered' && selectedOrder.deliveryDetails?.deliveryStatus !== 'delivery_confirmed' && (
                              <button
                                className="pd-btn pd-btn-success"
                                style={{ marginTop: '8px' }}
                                onClick={() => {
                                  setModalType('confirm_delivery');
                                  setModalData({ notes: 'Verified weight and quality at buyer unloading dock.' });
                                }}
                              >
                                🎉 Confirm Delivery Received
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* ========================================================================= */}
                  {/* SECTION 3: 🚛 3. TRANSPORTATION STATUS                                    */}
                  {/* ========================================================================= */}
                  <div id="pd-acc-transport" className={`pd-accordion-card ${openSections.transport ? 'pd-acc-open' : 'pd-acc-closed'}`}>
                    <button
                      type="button"
                      className="pd-accordion-trigger"
                      onClick={() => toggleSection('transport')}
                    >
                      <div className="pd-acc-title-group">
                        <span className="pd-acc-icon">🚛</span>
                        <div>
                          <h3>3. Transportation Status</h3>
                          <span className="pd-acc-subtitle">Carrier Fleet, Driver Contact & Live Transit Milestones</span>
                        </div>
                      </div>
                      <div className="pd-acc-meta-group">
                        <span className={`pd-tab-badge ${formatTransportStatus(selectedOrder).isDone ? 'pd-badge-done' : 'pd-badge-not-done'}`}>
                          {formatTransportStatus(selectedOrder).isDone ? '✅ Done' : '⏳ Not Done'}
                        </span>
                        <span className="pd-acc-toggle-pill">
                          {openSections.transport ? '▲ Collapse' : '▼ View Details'}
                        </span>
                      </div>
                    </button>

                    {openSections.transport && (
                      <div className="pd-accordion-content animate-fade-in">
                        <div className="pd-section-compact-grid">
                          {/* Carrier & Vehicle Info */}
                          <div className="pd-compact-card">
                            <div className="pd-compact-card-header">
                              <span className="pd-compact-card-title">
                                <span>🚛</span> Carrier & Fleet Details
                              </span>
                              <span className="pd-tab-badge pd-badge-done">
                                Dedicated Agro Transport
                              </span>
                            </div>

                            <div className="pd-compact-fields">
                              <div className="pd-compact-field">
                                <span className="pd-c-label">Logistics Partner</span>
                                <span className="pd-c-val font-bold">
                                  {selectedOrder.transportationDetails?.partnerName || 'Krushi Dedicated Logistics'}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Vehicle Registration</span>
                                <span className="pd-c-val font-mono">
                                  {selectedOrder.transportationDetails?.vehicleNumber || 'MH-12-AB-4502'}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Assigned Driver</span>
                                <span className="pd-c-val">
                                  {selectedOrder.transportationDetails?.driverName || 'Ramesh Patil'}
                                </span>
                              </div>

                              <div className="pd-compact-field">
                                <span className="pd-c-label">Driver Contact Number</span>
                                <span className="pd-c-val">
                                  {selectedOrder.transportationDetails?.driverContact || '+91 98220 12345'}
                                </span>
                              </div>

                              <div className="pd-compact-field field-full">
                                <span className="pd-c-label">Transit Conditions</span>
                                <span className="pd-c-val">
                                  "{selectedOrder.transportationDetails?.notes || selectedOrder.deliveryDetails?.notes || 'Clean, covered vehicle suitable for agricultural produce cargo.'}"
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Transit Milestones */}
                          <div className="pd-compact-card">
                            <div className="pd-compact-card-header">
                              <span className="pd-compact-card-title">
                                <span>📍</span> Real-Time Transit Milestones
                              </span>
                              <span className={`pd-tab-badge ${formatTransportStatus(selectedOrder).isDone ? 'pd-badge-done' : 'pd-badge-not-done'}`}>
                                {formatTransportStatus(selectedOrder).label}
                              </span>
                            </div>

                            <div className="pd-compact-fields">
                              <div className="pd-compact-field field-full">
                                <span className="pd-c-label">Milestone 1: Vehicle Assigned</span>
                                <span className="pd-c-val">
                                  ✅ Fleet assigned and inspected at Society aggregation yard.
                                </span>
                              </div>

                              <div className="pd-compact-field field-full">
                                <span className="pd-c-label">Milestone 2: Produce Dispatched</span>
                                <span className="pd-c-val">
                                  {selectedOrder.deliveryDetails?.dispatchDate
                                    ? `✅ Dispatched on ${new Date(selectedOrder.deliveryDetails.dispatchDate).toLocaleString('en-IN')}`
                                    : '⏳ Pending loading and vehicle departure'}
                                </span>
                              </div>

                              <div className="pd-compact-field field-full">
                                <span className="pd-c-label">Milestone 3: In Transit</span>
                                <span className="pd-c-val">
                                  {selectedOrder.deliveryDetails?.deliveryStatus === 'in_transit'
                                    ? '🚛 Currently in transit via National Highway corridor.'
                                    : selectedOrder.deliveryDetails?.actualDeliveryDate
                                    ? '✅ Transit completed safely.'
                                    : '⏳ Will activate upon departure.'}
                                </span>
                              </div>

                              <div className="pd-compact-field field-full">
                                <span className="pd-c-label">Milestone 4: Destination Arrival</span>
                                <span className="pd-c-val">
                                  {selectedOrder.deliveryDetails?.actualDeliveryDate
                                    ? `✅ Arrived at destination on ${new Date(selectedOrder.deliveryDetails.actualDeliveryDate).toLocaleString('en-IN')}`
                                    : '⏳ Awaiting shipment arrival'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              </>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* ACTION MODALS                                                             */}
      {/* ========================================================================= */}
      {modalType && createPortal(
        <div className="pd-submodal-overlay" onClick={() => setModalType(null)}>
          <div className="pd-submodal-card animate-scale-up" onClick={e => e.stopPropagation()}>
            <div className="pd-submodal-header">
              <h3>
                {modalType === 'buyer_pay' && '💸 Record Payment to Society'}
                {modalType === 'society_confirm_buyer' && '✅ Confirm Receipt of Buyer Payment'}
                {modalType === 'society_pay_farmer' && '🏦 Disburse Payment to Supplying Farmer'}
                {modalType === 'farmer_confirm' && '🌾 Confirm Receipt of Payment'}
                {modalType === 'dispatch' && '🚛 Dispatch Crop Lot & Assign Transport'}
                {modalType === 'deliver' && '📍 Mark Delivered at Destination'}
                {modalType === 'confirm_delivery' && '🎉 Confirm Delivery Receipt'}
                {modalType === 'report_issue' && '⚠️ Report Delivery Issue or Dispute'}
              </h3>
              <button className="pd-close-btn" onClick={() => setModalType(null)}>&times;</button>
            </div>

            {actionError && (
              <div className="pd-modal-error">
                <span>⚠️</span> {actionError}
              </div>
            )}

            <form onSubmit={handleExecuteAction} className="pd-submodal-form">
              {/* Buyer Send Payment */}
              {modalType === 'buyer_pay' && (
                <>
                  {/* Mode Selector */}
                  <div className="payment-mode-selector-grid" style={{ marginBottom: '16px' }}>
                    <button
                      type="button"
                      className={`mode-select-card ${(modalData.paymentMode || 'online') === 'online' ? 'active-online' : ''}`}
                      onClick={() => setModalData({
                        ...modalData,
                        paymentMode: 'online',
                        paymentMethod: 'PhonePe / GPay UPI',
                        paymentRef: modalData.paymentRef?.startsWith('CR-') ? `UPI-${Date.now().toString().slice(-8)}` : (modalData.paymentRef || `UPI-${Date.now().toString().slice(-8)}`)
                      })}
                    >
                      <div className="mode-card-icon">⚡</div>
                      <div className="mode-card-text">
                        <strong>Online Payment</strong>
                        <small>PhonePe, GPay, Paytm, NetBanking</small>
                      </div>
                      <span className="mode-pill-instant">Instant Settle</span>
                    </button>

                    <button
                      type="button"
                      className={`mode-select-card ${modalData.paymentMode === 'cash' ? 'active-cash' : ''}`}
                      onClick={() => setModalData({
                        ...modalData,
                        paymentMode: 'cash',
                        paymentMethod: 'Physical Cash Handover',
                        cashVoucher: `CR-B2S-${(selectedOrder?._id || '').slice(-6).toUpperCase()}`
                      })}
                    >
                      <div className="mode-card-icon">💵</div>
                      <div className="mode-card-text">
                        <strong>Cash Payment</strong>
                        <small>Mandi Office / Cash on Delivery</small>
                      </div>
                      <span className="mode-pill-cash">Voucher & PIN</span>
                    </button>
                  </div>

                  <div className="pd-form-group">
                    <label>Amount to Pay (INR)</label>
                    <input type="text" value={`₹${selectedOrder?.totalPrice?.toLocaleString('en-IN')}`} disabled className="pd-input font-bold" />
                  </div>

                  {(modalData.paymentMode || 'online') === 'online' ? (
                    <>
                      <div className="instant-notice-banner" style={{ margin: '8px 0 16px' }}>
                        <span className="instant-bolt">⚡</span>
                        <div>
                          <strong>Real-Time Online Settlement (Auto-Verified)</strong>
                          <p>Transfers directly to Society's registered account. Society does NOT need to manually click received — your payment completes immediately!</p>
                        </div>
                      </div>

                      <div className="pd-form-group">
                        <label>Online Payment Method</label>
                        <select
                          value={modalData.paymentMethod || 'PhonePe / GPay UPI'}
                          onChange={e => setModalData({ ...modalData, paymentMethod: e.target.value })}
                          className="pd-input"
                        >
                          <option value="PhonePe UPI">PhonePe UPI</option>
                          <option value="Google Pay (GPay)">Google Pay (GPay)</option>
                          <option value="Paytm UPI">Paytm UPI</option>
                          <option value="RTGS / NEFT">Direct Bank Transfer (RTGS / NEFT / IMPS)</option>
                          <option value="Direct Cooperative Account Transfer">Cooperative Account Transfer</option>
                        </select>
                      </div>

                      <div className="pd-form-group">
                        <label>Transaction Reference / UTR Number *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. UPI-9823482348"
                          value={modalData.paymentRef || `UPI-${Date.now().toString().slice(-8)}`}
                          onChange={e => setModalData({ ...modalData, paymentRef: e.target.value })}
                          className="pd-input font-mono"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="cash-voucher-slip" style={{ margin: '8px 0 16px' }}>
                        <div className="slip-top-band">
                          <span className="slip-logo">🌾 KRUSHIBAZAAR CASH VOUCHER</span>
                          <span className="slip-badge">PHYSICAL HANDOVER</span>
                        </div>
                        <div className="slip-details-grid">
                          <div className="slip-col">
                            <label>VOUCHER #</label>
                            <code className="slip-code">{modalData.cashVoucher || `CR-B2S-${(selectedOrder?._id || '').slice(-6).toUpperCase()}`}</code>
                          </div>
                          <div className="slip-col">
                            <label>AMOUNT</label>
                            <strong className="text-amber">₹{selectedOrder?.totalPrice?.toLocaleString('en-IN')}</strong>
                          </div>
                        </div>
                        <p className="slip-disclaimer">
                          ℹ️ Hand over physical cash notes to Society desk or delivery agent. Society will count currency in hand and confirm receipt.
                        </p>
                      </div>

                      <div className="pd-form-group">
                        <label>Cash Handover Location</label>
                        <select
                          value={modalData.cashLocation || 'Society Mandi Office'}
                          onChange={e => setModalData({ ...modalData, cashLocation: e.target.value })}
                          className="pd-input"
                        >
                          <option value="Society Mandi Office">Society Main Mandi Desk</option>
                          <option value="Cash on Delivery to Fleet Driver">Cash on Delivery (COD) to Fleet Driver</option>
                        </select>
                      </div>
                    </>
                  )}

                  <div className="pd-form-group">
                    <label>Notes / Remarks</label>
                    <input
                      type="text"
                      placeholder="Optional remarks"
                      value={modalData.notes || ''}
                      onChange={e => setModalData({ ...modalData, notes: e.target.value })}
                      className="pd-input"
                    />
                  </div>
                </>
              )}

              {/* Society Confirm Buyer Payment */}
              {modalType === 'society_confirm_buyer' && (
                <>
                  <div className="cash-voucher-slip" style={{ margin: '8px 0 16px' }}>
                    <div className="slip-top-band">
                      <span className="slip-logo">🌾 PHYSICAL CASH VERIFICATION</span>
                      <span className="slip-badge">IN-HAND RECEIPT</span>
                    </div>
                    <div className="slip-details-grid">
                      <div className="slip-col">
                        <label>VOUCHER #</label>
                        <code className="slip-code">{selectedOrder?.paymentDetails?.buyerCashVoucher || selectedOrder?.paymentDetails?.buyerPaymentRef}</code>
                      </div>
                      <div className="slip-col">
                        <label>PAYER</label>
                        <strong>{selectedOrder?.buyerId?.name || 'Buyer'}</strong>
                      </div>
                      <div className="slip-col">
                        <label>AMOUNT TO COUNT</label>
                        <strong className="text-amber">₹{selectedOrder?.totalPrice?.toLocaleString('en-IN')}</strong>
                      </div>
                    </div>
                    <p className="slip-disclaimer">
                      Please confirm that you have counted the full currency amount in hand before confirming receipt.
                    </p>
                  </div>

                  <div className="pd-form-group">
                    <label>Confirmation Remarks</label>
                    <input
                      type="text"
                      placeholder="e.g. Physical currency notes counted and verified at society desk"
                      value={modalData.notes || ''}
                      onChange={e => setModalData({ ...modalData, notes: e.target.value })}
                      className="pd-input"
                    />
                  </div>
                </>
              )}

              {/* Society Pay Farmer */}
              {modalType === 'society_pay_farmer' && (
                <>
                  {/* Mode Selector */}
                  <div className="payment-mode-selector-grid" style={{ marginBottom: '16px' }}>
                    <button
                      type="button"
                      className={`mode-select-card ${(modalData.paymentMode || 'online') === 'online' ? 'active-online' : ''}`}
                      onClick={() => setModalData({
                        ...modalData,
                        paymentMode: 'online',
                        paymentMethod: 'Direct DBT Bank Transfer',
                        paymentRef: modalData.paymentRef?.startsWith('CR-') ? `DBT-${Date.now().toString().slice(-8)}` : (modalData.paymentRef || `DBT-${Date.now().toString().slice(-8)}`)
                      })}
                    >
                      <div className="mode-card-icon">⚡</div>
                      <div className="mode-card-text">
                        <strong>Online DBT / Bank</strong>
                        <small>Auto-settled directly to Farmer</small>
                      </div>
                      <span className="mode-pill-instant">Auto-Complete</span>
                    </button>

                    <button
                      type="button"
                      className={`mode-select-card ${modalData.paymentMode === 'cash' ? 'active-cash' : ''}`}
                      onClick={() => setModalData({
                        ...modalData,
                        paymentMode: 'cash',
                        paymentMethod: 'Mandi Counter Cash Payout',
                        cashVoucher: `CR-S2F-${(selectedOrder?._id || '').slice(-6).toUpperCase()}`
                      })}
                    >
                      <div className="mode-card-icon">💵</div>
                      <div className="mode-card-text">
                        <strong>Cash Payout</strong>
                        <small>Mandi Counter / Cash Desk</small>
                      </div>
                      <span className="mode-pill-cash">Farmer Count</span>
                    </button>
                  </div>

                  <div className="pd-form-group">
                    <label>Farmer Payout Amount</label>
                    <input type="text" value={`₹${selectedOrder?.totalPrice?.toLocaleString('en-IN')}`} disabled className="pd-input font-bold" />
                  </div>

                  {(modalData.paymentMode || 'online') === 'online' ? (
                    <>
                      <div className="instant-notice-banner" style={{ margin: '8px 0 16px' }}>
                        <span className="instant-bolt">⚡</span>
                        <div>
                          <strong>Direct Bank Transfer / DBT (Auto-Completed)</strong>
                          <p>Directly credits farmer's account and marks the transaction completed immediately. Eliminates stuck orders!</p>
                        </div>
                      </div>

                      <div className="pd-form-group">
                        <label>Disbursement Method</label>
                        <select
                          value={modalData.paymentMethod || 'Direct DBT Bank Transfer'}
                          onChange={e => setModalData({ ...modalData, paymentMethod: e.target.value })}
                          className="pd-input"
                        >
                          <option value="Direct DBT Bank Transfer">Direct DBT Bank Transfer</option>
                          <option value="IMPS / RTGS Instant Transfer">IMPS / RTGS Instant Transfer</option>
                          <option value="PhonePe / GPay to Farmer">PhonePe / GPay to Farmer</option>
                          <option value="Society Account Cheque">Society Account Cheque</option>
                        </select>
                      </div>

                      <div className="pd-form-group">
                        <label>Disbursement UTR / Bank Reference Number *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. DBT-829384729"
                          value={modalData.paymentRef || `DBT-${Date.now().toString().slice(-8)}`}
                          onChange={e => setModalData({ ...modalData, paymentRef: e.target.value })}
                          className="pd-input font-mono"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="cash-voucher-slip farmer-payout-slip" style={{ margin: '8px 0 16px' }}>
                        <div className="slip-top-band">
                          <span className="slip-logo">🌾 MANDI CASH DISBURSAL VOUCHER</span>
                          <span className="slip-badge">COUNTER PAYOUT</span>
                        </div>
                        <div className="slip-details-grid">
                          <div className="slip-col">
                            <label>VOUCHER #</label>
                            <code className="slip-code">{modalData.cashVoucher || `CR-S2F-${(selectedOrder?._id || '').slice(-6).toUpperCase()}`}</code>
                          </div>
                          <div className="slip-col">
                            <label>FARMER</label>
                            <strong>{selectedOrder?.cropListingId?.farmerId?.fullName || selectedOrder?.farmerUserId?.name || 'Farmer'}</strong>
                          </div>
                          <div className="slip-col">
                            <label>CASH AMOUNT</label>
                            <strong className="text-amber">₹{selectedOrder?.totalPrice?.toLocaleString('en-IN')}</strong>
                          </div>
                        </div>
                        <p className="slip-disclaimer">
                          Hand over cash notes at Mandi counter. Farmer will count currency in hand and confirm receipt.
                        </p>
                      </div>
                    </>
                  )}

                  <div className="pd-form-group">
                    <label>Disbursement Notes</label>
                    <input
                      type="text"
                      placeholder="Optional voucher / ledger remarks"
                      value={modalData.notes || ''}
                      onChange={e => setModalData({ ...modalData, notes: e.target.value })}
                      className="pd-input"
                    />
                  </div>
                </>
              )}

              {/* Farmer Confirm Payment */}
              {modalType === 'farmer_confirm' && (
                <>
                  <div className="cash-voucher-slip farmer-payout-slip" style={{ margin: '8px 0 16px' }}>
                    <div className="slip-top-band">
                      <span className="slip-logo">🌾 CASH PAYOUT RECEIPT</span>
                      <span className="slip-badge">IN-HAND RECEIPT</span>
                    </div>
                    <div className="slip-details-grid">
                      <div className="slip-col">
                        <label>VOUCHER #</label>
                        <code className="slip-code">{selectedOrder?.paymentDetails?.farmerCashVoucher || selectedOrder?.paymentDetails?.farmerPaymentRef}</code>
                      </div>
                      <div className="slip-col">
                        <label>AMOUNT RECEIVED</label>
                        <strong className="text-amber">₹{selectedOrder?.totalPrice?.toLocaleString('en-IN')}</strong>
                      </div>
                    </div>
                    <p className="slip-disclaimer">
                      Please confirm that you have counted and received the physical cash from <strong>{selectedOrder?.societyId?.companyName || selectedOrder?.societyId?.name || 'Society'}</strong>.
                    </p>
                  </div>

                  <div className="pd-form-group">
                    <label>Verification Remarks</label>
                    <input
                      type="text"
                      placeholder="e.g. Physical cash counted and verified in hand"
                      value={modalData.notes || ''}
                      onChange={e => setModalData({ ...modalData, notes: e.target.value })}
                      className="pd-input"
                    />
                  </div>
                </>
              )}

              {/* Dispatch Modal */}
              {modalType === 'dispatch' && (
                <>
                  <div className="pd-form-row">
                    <div className="pd-form-group">
                      <label>Shipping / Waybill Reference *</label>
                      <input
                        type="text"
                        required
                        value={modalData.shippingRef || ''}
                        onChange={e => setModalData({ ...modalData, shippingRef: e.target.value })}
                        className="pd-input font-mono"
                      />
                    </div>
                    <div className="pd-form-group">
                      <label>Logistics / Carrier Partner</label>
                      <input
                        type="text"
                        value={modalData.partnerName || ''}
                        onChange={e => setModalData({ ...modalData, partnerName: e.target.value })}
                        className="pd-input"
                      />
                    </div>
                  </div>

                  <div className="pd-form-row">
                    <div className="pd-form-group">
                      <label>Vehicle Number</label>
                      <input
                        type="text"
                        placeholder="e.g. MH-12-AB-1234"
                        value={modalData.vehicleNumber || ''}
                        onChange={e => setModalData({ ...modalData, vehicleNumber: e.target.value })}
                        className="pd-input font-mono"
                      />
                    </div>
                    <div className="pd-form-group">
                      <label>Driver Name & Contact</label>
                      <input
                        type="text"
                        placeholder="e.g. Ramesh Patil (+91 98220...)"
                        value={modalData.driverContact || ''}
                        onChange={e => setModalData({ ...modalData, driverContact: e.target.value })}
                        className="pd-input"
                      />
                    </div>
                  </div>

                  <div className="pd-form-group">
                    <label>Expected Delivery Date</label>
                    <input
                      type="date"
                      value={modalData.estimatedDelivery || ''}
                      onChange={e => setModalData({ ...modalData, estimatedDelivery: e.target.value })}
                      className="pd-input"
                    />
                  </div>

                  <div className="pd-form-group">
                    <label>Dispatch Remarks</label>
                    <input
                      type="text"
                      value={modalData.notes || ''}
                      onChange={e => setModalData({ ...modalData, notes: e.target.value })}
                      className="pd-input"
                    />
                  </div>
                </>
              )}

              {/* Mark Delivered Modal */}
              {modalType === 'deliver' && (
                <>
                  <div className="pd-form-group">
                    <label>Actual Delivery Date</label>
                    <input
                      type="date"
                      value={modalData.actualDeliveryDate || ''}
                      onChange={e => setModalData({ ...modalData, actualDeliveryDate: e.target.value })}
                      className="pd-input"
                    />
                  </div>
                  <div className="pd-form-group">
                    <label>Delivery Confirmation Remarks</label>
                    <input
                      type="text"
                      value={modalData.notes || ''}
                      onChange={e => setModalData({ ...modalData, notes: e.target.value })}
                      className="pd-input"
                    />
                  </div>
                </>
              )}

              {/* Confirm Delivery Modal */}
              {modalType === 'confirm_delivery' && (
                <>
                  <p className="pd-confirm-text">
                    By confirming delivery receipt, you certify that you have received and inspected the <strong>{selectedOrder?.quantity} {selectedOrder?.unit}</strong> of <strong>{selectedOrder?.cropListingId?.cropName}</strong>.
                  </p>
                  <div className="pd-form-group">
                    <label>Receipt & Inspection Feedback</label>
                    <textarea
                      rows={3}
                      value={modalData.notes || ''}
                      onChange={e => setModalData({ ...modalData, notes: e.target.value })}
                      className="pd-input"
                    ></textarea>
                  </div>
                </>
              )}

              {/* Report Issue Modal */}
              {modalType === 'report_issue' && (
                <>
                  <div className="pd-form-group">
                    <label>Issue Type</label>
                    <select
                      value={modalData.issueType || 'Transit Damage'}
                      onChange={e => setModalData({ ...modalData, issueType: e.target.value })}
                      className="pd-input"
                    >
                      <option value="Transit Damage">Produce Damage in Transit</option>
                      <option value="Quality Discrepancy">Quality Discrepancy (Grade Mismatch)</option>
                      <option value="Quantity Shortage">Quantity Shortage</option>
                      <option value="Transit Delay">Severe Transit Delay</option>
                      <option value="Wrong Delivery Location">Wrong Delivery Location</option>
                      <option value="Payment Dispute">Payment Settlement Issue</option>
                      <option value="Other Problem">Other Problem</option>
                    </select>
                  </div>
                  <div className="pd-form-group">
                    <label>Detailed Description of Issue *</label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Please provide exact details of the discrepancy or damage observed..."
                      value={modalData.description || ''}
                      onChange={e => setModalData({ ...modalData, description: e.target.value })}
                      className="pd-input"
                    ></textarea>
                  </div>
                </>
              )}

              {/* Modal Buttons */}
              <div className="pd-submodal-actions">
                <button
                  type="button"
                  className="pd-btn pd-btn-outline"
                  onClick={() => setModalType(null)}
                  disabled={submittingAction}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`pd-btn ${modalType === 'report_issue' ? 'pd-btn-danger' : 'pd-btn-primary'}`}
                  disabled={submittingAction}
                >
                  {submittingAction ? 'Processing...' : 'Confirm & Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
