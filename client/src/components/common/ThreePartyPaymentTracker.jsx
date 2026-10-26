import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './ThreePartyPaymentTracker.css';

/**
 * ThreePartyPaymentTracker
 * Implements transparent, transaction-specific payment tracking among:
 * 1. Supplying Farmer
 * 2. Agricultural Cooperative Society
 * 3. Buyer / Agro-Industry
 * 
 * Strict 5-Stage Pipeline:
 * Stage 1: Buyer pays Society
 * Stage 2: Society confirms receipt from Buyer
 * Stage 3: Society transfers payment to Farmer
 * Stage 4: Farmer confirms receipt of Society payment
 * Stage 5: Buyer verifies Society-to-Farmer payment completion
 */
export default function ThreePartyPaymentTracker({ order, onUpdate, compact = false }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [expandedStep, setExpandedStep] = useState(2);
  const [showTimeline, setShowTimeline] = useState(false);
  
  if (!order) return null;

  const payment = order.paymentDetails || {};
  const currentUserId = user?._id?.toString() || '';

  // Determine user's role in this specific transaction
  const buyerId = (order.buyerId?._id || order.buyerId || '').toString();
  const societyId = (order.societyId?._id || order.societyId || '').toString();
  const farmerUserId = (order.farmerUserId || order.cropListingId?.userId || order.cropListingId?.farmerId?._id || order.cropListingId?.farmerId || '').toString();

  const isBuyer = user?.role === 'buyer' || user?.role === 'industry' || currentUserId === buyerId;
  const isSociety = user?.role === 'society' || currentUserId === societyId;
  const isFarmer = user?.role === 'farmer' || currentUserId === farmerUserId;

  const buyerName = order.buyerId?.name || order.buyerId?.fullName || order.buyerId?.companyName || 'Buyer';
  const societyName = order.societyId?.companyName || order.societyId?.name || 'Agricultural Society';
  const farmerName = order.cropListingId?.farmerId?.fullName || order.cropListingId?.farmerId?.name || 'Supplying Farmer';

  const buyerStatus = payment.buyerToSocietyStatus || (['buyer_paid_society', 'completed'].includes(order.status) ? 'received' : 'pending');
  const societyFarmerStatus = payment.societyToFarmerStatus || (order.status === 'completed' ? 'received' : 'pending');
  const buyerLegDone = buyerStatus === 'received';
  const farmerLegDone = societyFarmerStatus === 'received';
  const isCompleted = payment.overallPaymentStatus === 'completed' || (buyerLegDone && farmerLegDone) || order.status === 'completed';

  // Crop & Financial Calculations
  const crop = order.cropListingId || {};
  const cropRawName = crop.cropName || 'Agricultural Produce';
  const cropGrade = crop.qualityGrade || '';
  const quantity = order.quantity || 1;
  const unit = order.unit || crop.unit || 'Quintal';
  const totalPrice = order.totalPrice || 0;
  const unitRate = quantity > 0 ? Math.round(totalPrice / quantity) : totalPrice;
  const orderDate = order.createdAt ? new Date(order.createdAt) : new Date();
  const shortOrderId = (order._id || '').slice(-6).toUpperCase();
  const cropLotCode = crop.listingCode || `KB-${shortOrderId}`;
  const cropTitleFormatted = cropRawName.includes('[') 
    ? cropRawName 
    : `${cropRawName}${cropGrade ? ` Grade-${cropGrade}` : ''} [${cropLotCode}]`;

  // Dual-mode Forms State (Online real-time vs Cash physical handover)
  const [buyerModalOpen, setBuyerModalOpen] = useState(false);
  const [buyerForm, setBuyerForm] = useState({
    paymentMode: 'online', // 'online' or 'cash'
    paymentMethod: 'PhonePe UPI',
    paymentRef: `UPI-${Date.now().toString().slice(-8)}`,
    cashVoucher: `CR-B2S-${shortOrderId}`,
    cashLocation: 'Society Mandi Office',
    notes: ''
  });

  const [societyFarmerModalOpen, setSocietyFarmerModalOpen] = useState(false);
  const [societyFarmerForm, setSocietyFarmerForm] = useState({
    paymentMode: 'online', // 'online' or 'cash'
    paymentMethod: 'Direct DBT Bank Transfer',
    paymentRef: `DBT-${Date.now().toString().slice(-8)}`,
    cashVoucher: `CR-S2F-${shortOrderId}`,
    cashLocation: 'Society Mandi Cash Counter',
    notes: ''
  });

  const [farmerConfirmModalOpen, setFarmerConfirmModalOpen] = useState(false);
  const [farmerNotes, setFarmerNotes] = useState('');
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);

  // API Calls
  const handleBuyerSendPayment = async (e) => {
    e.preventDefault();
    const isOnline = buyerForm.paymentMode === 'online';
    const finalRef = isOnline 
      ? (buyerForm.paymentRef?.trim() || `UPI-${Date.now().toString().slice(-8)}`)
      : (buyerForm.cashVoucher?.trim() || `CR-B2S-${shortOrderId}`);
    
    setLoading(true);
    setError('');
    try {
      const res = await axios.put(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/${order._id}/payment/buyer-send`,
        {
          ...buyerForm,
          paymentRef: finalRef,
          cashVoucher: finalRef
        },
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      setSuccessMsg(isOnline 
        ? '⚡ Real-time Online Payment Successful! Verified and credited directly to Society account.' 
        : '💵 Physical Cash Handover Recorded! Awaiting physical cash verification by Society.');
      setBuyerModalOpen(false);
      if (onUpdate) onUpdate(res.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to submit payment details');
    } finally {
      setLoading(false);
    }
  };

  const handleSocietyConfirmBuyerReceipt = async () => {
    if (!window.confirm(`Confirm receipt of ₹${order.totalPrice?.toLocaleString('en-IN')} physical cash in hand from buyer (${buyerName})?`)) return;
    setLoading(true);
    setError('');
    try {
      const res = await axios.put(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/${order._id}/payment/society-confirm-receipt`,
        { notes: 'Physical cash verified and received in hand at Society desk' },
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      setSuccessMsg('Physical cash receipt confirmed successfully! You can now disburse payout to the farmer.');
      if (onUpdate) onUpdate(res.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to confirm buyer payment');
    } finally {
      setLoading(false);
    }
  };

  const handleSocietyPayFarmer = async (e) => {
    e.preventDefault();
    const isOnline = societyFarmerForm.paymentMode === 'online';
    const finalRef = isOnline 
      ? (societyFarmerForm.paymentRef?.trim() || `DBT-${Date.now().toString().slice(-8)}`)
      : (societyFarmerForm.cashVoucher?.trim() || `CR-S2F-${shortOrderId}`);
    
    setLoading(true);
    setError('');
    try {
      const res = await axios.put(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/${order._id}/payment/society-pay-farmer`,
        {
          ...societyFarmerForm,
          paymentRef: finalRef,
          cashVoucher: finalRef
        },
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      setSuccessMsg(isOnline 
        ? `⚡ Direct DBT payout settled into ${farmerName}'s bank account. Transaction 100% completed!` 
        : `💵 Cash payout issued at Mandi counter. Awaiting farmer cash acknowledgment.`);
      setSocietyFarmerModalOpen(false);
      if (onUpdate) onUpdate(res.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to record payment to farmer');
    } finally {
      setLoading(false);
    }
  };

  const handleFarmerConfirmReceipt = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.put(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/${order._id}/payment/farmer-confirm-receipt`,
        { notes: farmerNotes || 'Physical cash counted and received in hand at Society counter' },
        { headers: { Authorization: `Bearer ${user.token}` } }
      );
      setSuccessMsg('You have confirmed physical cash receipt! The 3-party transaction is now fully completed.');
      setFarmerConfirmModalOpen(false);
      if (onUpdate) onUpdate(res.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to confirm payment receipt');
    } finally {
      setLoading(false);
    }
  };

  // Timeline step statuses
  const step1Done = true; // Order finalized
  const step2Done = buyerStatus === 'sent' || buyerStatus === 'received';
  const step3Done = buyerStatus === 'received';
  const step4Done = societyFarmerStatus === 'sent' || societyFarmerStatus === 'received';
  const step5Done = societyFarmerStatus === 'received';

  // Overall payment progress percentage
  const stepsCompleted = [step1Done, step2Done, step3Done, step4Done, step5Done].filter(Boolean).length;
  const progressPercent = Math.round((stepsCompleted / 5) * 100);

  // Get overall status info
  const getOverallStatus = () => {
    if (isCompleted) return { text: 'Fully Settled', icon: '🎉', cls: 'status-hero-done' };
    if (step4Done && !step5Done) return { text: 'Cash Disbursed (Farmer Count Pending)', icon: '💵', cls: 'status-hero-progress' };
    if (step3Done) return { text: 'Society Received (Payout Ready)', icon: '✅', cls: 'status-hero-progress' };
    if (step2Done && !step3Done) return { text: 'Cash Handed Over (Society Count Pending)', icon: '⏳', cls: 'status-hero-warning' };
    return { text: 'Payment Pending', icon: '💳', cls: 'status-hero-pending' };
  };

  const overallStatus = getOverallStatus();

  const toggleStep = (stepNum) => {
    setExpandedStep(expandedStep === stepNum ? null : stepNum);
  };

  // Determine if there is an active action pending for the logged-in user
  let actionRequired = null;
  if (!isCompleted) {
    // Stage 4/5: Farmer physical cash confirmation (only needed if cash was used, since online auto-settles!)
    if (isFarmer && step4Done && !step5Done) {
      actionRequired = {
        title: 'Action Required: Confirm Physical Cash Received in Hand',
        description: `${societyName} disbursed ₹${totalPrice.toLocaleString('en-IN')} in physical cash at Mandi counter (Voucher: ${payment.farmerCashVoucher || payment.farmerPaymentRef || 'Direct Cash'}). Please count the currency notes in hand and confirm receipt.`,
        buttonText: '💵 Confirm Cash Received in Hand',
        badge: 'Cash Payout',
        handler: () => setFarmerConfirmModalOpen(true)
      };
    } else if (isSociety && buyerStatus === 'sent' && !step3Done) {
      // Stage 2/3: Society physical cash verification (only needed if buyer paid cash, since online auto-verifies!)
      actionRequired = {
        title: 'Action Required: Verify Physical Cash Received from Buyer',
        description: `Buyer ${buyerName} recorded physical cash payment of ₹${totalPrice.toLocaleString('en-IN')} (Voucher: ${payment.buyerCashVoucher || payment.buyerPaymentRef || 'Cash'}). Please count physical currency in hand to confirm.`,
        buttonText: '💵 Confirm Physical Cash Received in Hand',
        badge: 'Cash Handover',
        handler: handleSocietyConfirmBuyerReceipt
      };
    } else if (isSociety && buyerStatus === 'received' && !step4Done) {
      // Stage 3/4: Society disburses to farmer
      actionRequired = {
        title: 'Action Required: Disburse Payout to Farmer',
        description: `Buyer payment verified. Disburse ₹${totalPrice.toLocaleString('en-IN')} to farmer ${farmerName} (Choose Online Instant DBT or Mandi Cash Counter Payout).`,
        buttonText: '💸 Disburse Payout to Farmer',
        badge: 'Disbursement Due',
        handler: () => setSocietyFarmerModalOpen(true)
      };
    } else if (isBuyer && buyerStatus === 'pending') {
      // Stage 1/2: Buyer payment due
      actionRequired = {
        title: 'Action Required: Payment Due for Crop Order',
        description: `Please transfer ₹${totalPrice.toLocaleString('en-IN')} to ${societyName} via Online (PhonePe / GPay / UPI / NetBanking) or Physical Cash.`,
        buttonText: '💳 Pay Society Now',
        badge: 'Payment Due',
        handler: () => setBuyerModalOpen(true)
      };
    }
  }

  return (
    <div className={`three-party-tracker ${compact ? 'tracker-compact' : ''}`}>
      {error && <div className="tracker-alert alert-error">{error}</div>}
      {successMsg && <div className="tracker-alert alert-success">{successMsg}</div>}

      {/* ====== HERO CROP & DEAL CARD ====== */}
      <div className="crop-deal-hero-card">
        <div className="crop-hero-top-row">
          <div className="crop-hero-title-area">
            <h3 className="crop-hero-title">{cropTitleFormatted}</h3>
            <div className="crop-hero-participants-row">
              <span className="hero-party-chip farmer-chip">👨‍🌾 {farmerName}</span>
              <span className="hero-flow-arrow">→</span>
              <span className="hero-party-chip society-chip">🏢 {societyName}</span>
              <span className="hero-flow-arrow">→</span>
              <span className="hero-party-chip buyer-chip">💼 {buyerName}</span>
            </div>
          </div>
          <div className={`status-hero-badge ${overallStatus.cls}`}>
            <span>{overallStatus.icon}</span>
            <span>{overallStatus.text}</span>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="crop-hero-metrics-grid">
          <div className="crop-metric-col">
            <span className="crop-metric-label">DEAL PRICE</span>
            <span className="crop-metric-value value-green">
              ₹{unitRate.toLocaleString('en-IN')}/{unit}
            </span>
          </div>
          <div className="crop-metric-col">
            <span className="crop-metric-label">QUANTITY</span>
            <span className="crop-metric-value value-dark">
              {quantity} {unit}
            </span>
          </div>
          <div className="crop-metric-col">
            <span className="crop-metric-label">TOTAL VALUE</span>
            <span className="crop-metric-value value-green">
              ₹{totalPrice.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Payment Progress Bar */}
        <div className="payment-progress-section">
          <div className="progress-bar-header">
            <span className="progress-label">Payment Progress</span>
            <span className="progress-percent">{progressPercent}%</span>
          </div>
          <div className="progress-bar-track">
            <div 
              className={`progress-bar-fill ${isCompleted ? 'progress-complete' : ''}`} 
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="progress-legs-summary">
            <div className={`leg-mini-chip ${buyerLegDone ? 'leg-done' : step2Done ? 'leg-in-progress' : 'leg-not-done'}`}>
              <span className="leg-mini-icon">{buyerLegDone ? '✅' : step2Done ? '⏳' : '○'}</span>
              <span>Buyer → Society</span>
            </div>
            <div className={`leg-mini-chip ${farmerLegDone ? 'leg-done' : step4Done ? 'leg-in-progress' : 'leg-not-done'}`}>
              <span className="leg-mini-icon">{farmerLegDone ? '✅' : step4Done ? '⏳' : '○'}</span>
              <span>Society → Farmer</span>
            </div>
          </div>
        </div>

        {/* Action Required Banner if pending for current user */}
        {actionRequired && (
          <div className="hero-action-alert-banner">
            <div className="action-alert-left">
              <span className="action-alert-icon">⚡</span>
              <div>
                <strong className="action-alert-title">{actionRequired.title}</strong>
                <p className="action-alert-desc">{actionRequired.description}</p>
              </div>
            </div>
            <button
              type="button"
              className="action-alert-btn"
              onClick={actionRequired.handler}
              disabled={loading}
            >
              {actionRequired.buttonText}
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="crop-hero-divider"></div>
        <div className="crop-hero-footer">
          <div className="crop-hero-timestamp">
            <span className="clock-icon">🕒</span>
            <span>
              {orderDate.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })} at {orderDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toLowerCase()}
            </span>
            <span className="footer-order-id">• Order #{shortOrderId}</span>
          </div>
          <div className="crop-hero-actions">
            <button
              type="button"
              className={`btn-payment-status-toggle ${showTimeline ? 'active' : ''}`}
              onClick={() => {
                setShowTimeline(prev => !prev);
                if (!showTimeline && expandedStep === null) {
                  setExpandedStep(2);
                }
              }}
              title={showTimeline ? 'Click to hide payment timeline' : 'Click to view full 5-stage payment timeline'}
            >
              <span className="btn-toggle-icon">📊</span>
              <span>Payment Status</span>
              <span className="btn-toggle-arrow">{showTimeline ? '▴' : '▾'}</span>
            </button>
            <button
              type="button"
              className="btn-view-receipt"
              onClick={() => setReceiptModalOpen(true)}
            >
              🧾 View Receipt
            </button>
          </div>
        </div>
      </div>

      {/* ====== INTERACTIVE TIMELINE (Revealed on Payment Status click) ====== */}
      {showTimeline && (
        <div className="timeline-section animate-slide-down">
          <div className="timeline-section-header">
            <h4>📋 Payment Timeline</h4>
            <small>Click on any step to view details</small>
          </div>

        <div className="timeline-stepper">
          {/* Step 1 */}
          <div 
            className={`step-item ${step1Done ? 'step-completed' : ''} ${expandedStep === 1 ? 'step-expanded' : ''}`}
            onClick={() => toggleStep(1)}
          >
            <div className="step-circle">1</div>
            <div className="step-content">
              <h4>Purchase Finalized</h4>
              <span className={`step-badge badge-received`}>✅ Confirmed</span>
            </div>
          </div>

          <div className={`step-connector ${step2Done ? 'connector-active' : ''}`}></div>

          {/* Step 2 */}
          <div 
            className={`step-item ${step2Done ? (step3Done ? 'step-completed' : 'step-in-progress') : 'step-pending'} ${expandedStep === 2 ? 'step-expanded' : ''}`}
            onClick={() => toggleStep(2)}
          >
            <div className="step-circle">2</div>
            <div className="step-content">
              <h4>Buyer Pays Society</h4>
              <span className={`step-badge badge-${buyerStatus}`}>
                {buyerStatus === 'received' ? '✅ Paid & Confirmed' : 
                 buyerStatus === 'sent' ? '⏳ Sent' : '○ Pending'}
              </span>
            </div>
          </div>

          <div className={`step-connector ${step3Done ? 'connector-active' : ''}`}></div>

          {/* Step 3 */}
          <div 
            className={`step-item ${step3Done ? 'step-completed' : 'step-pending'} ${expandedStep === 3 ? 'step-expanded' : ''}`}
            onClick={() => toggleStep(3)}
          >
            <div className="step-circle">3</div>
            <div className="step-content">
              <h4>Society Confirms</h4>
              <span className={`step-badge ${step3Done ? 'badge-received' : 'badge-pending'}`}>
                {step3Done ? '✅ Confirmed' : '○ Awaiting'}
              </span>
            </div>
          </div>

          <div className={`step-connector ${step4Done ? 'connector-active' : ''}`}></div>

          {/* Step 4 */}
          <div 
            className={`step-item ${step4Done ? (step5Done ? 'step-completed' : 'step-in-progress') : 'step-pending'} ${expandedStep === 4 ? 'step-expanded' : ''}`}
            onClick={() => toggleStep(4)}
          >
            <div className="step-circle">4</div>
            <div className="step-content">
              <h4>Society Pays Farmer</h4>
              <span className={`step-badge ${step5Done ? 'badge-completed' : step4Done ? 'badge-sent' : 'badge-pending'}`}>
                {step5Done ? '✅ Received' : step4Done ? '📤 Sent' : '○ Pending'}
              </span>
            </div>
          </div>

          <div className={`step-connector ${step5Done ? 'connector-active' : ''}`}></div>

          {/* Step 5 */}
          <div 
            className={`step-item ${step5Done ? 'step-completed' : 'step-pending'} ${expandedStep === 5 ? 'step-expanded' : ''}`}
            onClick={() => toggleStep(5)}
          >
            <div className="step-circle">5</div>
            <div className="step-content">
              <h4>Farmer Confirms</h4>
              <span className={`step-badge ${step5Done ? 'badge-completed' : 'badge-pending'}`}>
                {step5Done ? '✅ Closed' : '○ Awaiting'}
              </span>
            </div>
          </div>
        </div>

        {/* Expandable Detail Panels */}
        {expandedStep === 1 && (
          <div className="step-detail-panel animate-slide-down">
            <div className="detail-panel-header">
              <span className="detail-step-num">Step 1</span>
              <h4>Purchase Finalized</h4>
            </div>
            <div className="detail-panel-body">
              <div className="detail-info-grid">
                <div className="detail-info-item">
                  <span className="detail-label">Order Date</span>
                  <span className="detail-value">{orderDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Crop</span>
                  <span className="detail-value">{cropRawName} {cropGrade ? `(Grade ${cropGrade})` : ''}</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Amount</span>
                  <span className="detail-value detail-value-green">₹{totalPrice.toLocaleString('en-IN')}</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Status</span>
                  <span className="detail-value"><span className="detail-badge-done">✅ Order Confirmed</span></span>
                </div>
              </div>
            </div>
          </div>
        )}

        {expandedStep === 2 && (
          <div className="step-detail-panel animate-slide-down">
            <div className="detail-panel-header">
              <span className="detail-step-num">Step 2</span>
              <h4>Buyer → Society Payment</h4>
            </div>
            <div className="detail-panel-body">
              <div className="detail-info-grid">
                <div className="detail-info-item">
                  <span className="detail-label">Settlement Amount</span>
                  <span className="detail-value detail-value-green">₹{totalPrice.toLocaleString('en-IN')}</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Payer</span>
                  <span className="detail-value">{buyerName}</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Receiver</span>
                  <span className="detail-value">{societyName}</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Status</span>
                  <span className="detail-value">
                    {buyerLegDone ? <span className="detail-badge-done">✅ Confirmed & Credited</span>
                     : buyerStatus === 'sent' ? <span className="detail-badge-progress">⏳ Sent, Awaiting Confirmation</span>
                     : <span className="detail-badge-pending">○ Pending Payment</span>}
                  </span>
                </div>
                {payment.buyerPaymentRef && (
                  <div className="detail-info-item detail-info-full">
                    <span className="detail-label">Transaction Ref / UTR</span>
                    <code className="detail-code">{payment.buyerPaymentRef}</code>
                  </div>
                )}
                {payment.buyerPaymentMethod && (
                  <div className="detail-info-item">
                    <span className="detail-label">Payment Method</span>
                    <span className="detail-value">{payment.buyerPaymentMethod}</span>
                  </div>
                )}
                {payment.buyerPaymentSentAt && (
                  <div className="detail-info-item">
                    <span className="detail-label">Sent On</span>
                    <span className="detail-value">{new Date(payment.buyerPaymentSentAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </div>
                )}
                {payment.buyerToSocietyConfirmedAt && (
                  <div className="detail-info-item">
                    <span className="detail-label">Confirmed On</span>
                    <span className="detail-value">{new Date(payment.buyerToSocietyConfirmedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </div>
                )}
              </div>

              {isBuyer && buyerStatus === 'pending' && (
                <div className="step-inline-action-row">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setBuyerModalOpen(true)}
                    disabled={loading}
                  >
                    💳 Send Payment to Society
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {expandedStep === 3 && (
          <div className="step-detail-panel animate-slide-down">
            <div className="detail-panel-header">
              <span className="detail-step-num">Step 3</span>
              <h4>Society Receipt Confirmation</h4>
            </div>
            <div className="detail-panel-body">
              <div className="detail-info-grid">
                <div className="detail-info-item">
                  <span className="detail-label">Confirming Party</span>
                  <span className="detail-value">{societyName}</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Amount Confirmed</span>
                  <span className="detail-value detail-value-green">₹{totalPrice.toLocaleString('en-IN')}</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Status</span>
                  <span className="detail-value">
                    {step3Done ? <span className="detail-badge-done">✅ Verified & Credited</span>
                     : <span className="detail-badge-pending">○ Awaiting Verification</span>}
                  </span>
                </div>
                {payment.buyerToSocietyConfirmedAt && (
                  <div className="detail-info-item">
                    <span className="detail-label">Confirmed On</span>
                    <span className="detail-value">{new Date(payment.buyerToSocietyConfirmedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </div>
                )}
              </div>

              {isSociety && buyerStatus === 'sent' && (
                <div className="step-inline-action-row">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={handleSocietyConfirmBuyerReceipt}
                    disabled={loading}
                  >
                    ✅ Confirm Buyer Payment
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {expandedStep === 4 && (
          <div className="step-detail-panel animate-slide-down">
            <div className="detail-panel-header">
              <span className="detail-step-num">Step 4</span>
              <h4>Society → Farmer Payout</h4>
            </div>
            <div className="detail-panel-body">
              <div className="detail-info-grid">
                <div className="detail-info-item">
                  <span className="detail-label">Farmer Payout</span>
                  <span className="detail-value detail-value-green">₹{totalPrice.toLocaleString('en-IN')}</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Payer</span>
                  <span className="detail-value">{societyName}</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Receiving Farmer</span>
                  <span className="detail-value">{farmerName}</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Status</span>
                  <span className="detail-value">
                    {step5Done ? <span className="detail-badge-done">✅ Confirmed by Farmer</span>
                     : step4Done ? <span className="detail-badge-progress">📤 Disbursed, Awaiting Confirmation</span>
                     : <span className="detail-badge-pending">○ Pending Disbursement</span>}
                  </span>
                </div>
                {payment.farmerPaymentRef && (
                  <div className="detail-info-item detail-info-full">
                    <span className="detail-label">Disbursement Ref</span>
                    <code className="detail-code">{payment.farmerPaymentRef}</code>
                  </div>
                )}
                {payment.farmerPaymentMethod && (
                  <div className="detail-info-item">
                    <span className="detail-label">Payment Method</span>
                    <span className="detail-value">{payment.farmerPaymentMethod}</span>
                  </div>
                )}
                {payment.societyPaymentSentAt && (
                  <div className="detail-info-item">
                    <span className="detail-label">Disbursed On</span>
                    <span className="detail-value">{new Date(payment.societyPaymentSentAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </div>
                )}
              </div>

              {isSociety && buyerStatus === 'received' && !step4Done && (
                <div className="step-inline-action-row">
                  <button
                    className="btn btn-success btn-sm"
                    onClick={() => setSocietyFarmerModalOpen(true)}
                    disabled={loading}
                  >
                    💸 Disburse to Farmer ({farmerName})
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {expandedStep === 5 && (
          <div className="step-detail-panel animate-slide-down">
            <div className="detail-panel-header">
              <span className="detail-step-num">Step 5</span>
              <h4>Farmer Receipt Confirmation</h4>
            </div>
            <div className="detail-panel-body">
              <div className="detail-info-grid">
                <div className="detail-info-item">
                  <span className="detail-label">Confirming Farmer</span>
                  <span className="detail-value">{farmerName}</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Amount Received</span>
                  <span className="detail-value detail-value-green">₹{totalPrice.toLocaleString('en-IN')}</span>
                </div>
                <div className="detail-info-item">
                  <span className="detail-label">Status</span>
                  <span className="detail-value">
                    {step5Done ? <span className="detail-badge-done">✅ Confirmed & Closed</span>
                     : <span className="detail-badge-pending">○ Awaiting Farmer Confirmation</span>}
                  </span>
                </div>
                {payment.farmerConfirmedAt && (
                  <div className="detail-info-item">
                    <span className="detail-label">Confirmed On</span>
                    <span className="detail-value">{new Date(payment.farmerConfirmedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </div>
                )}
              </div>

              {isFarmer && step4Done && !step5Done && (
                <div className="step-inline-action-row">
                  <button
                    className="btn btn-success btn-sm"
                    onClick={() => setFarmerConfirmModalOpen(true)}
                    disabled={loading}
                  >
                    ✅ Confirm Payment Received
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Informational Status when awaiting another party */}
        {!isCompleted && !actionRequired && (
          <div className="timeline-waiting-notice">
            <span className="waiting-icon">⏳</span>
            <span>
              {step4Done
                ? `Awaiting farmer (${farmerName}) to confirm payout receipt.`
                : step3Done
                ? `Awaiting society (${societyName}) to disburse payout to farmer.`
                : step2Done
                ? `Awaiting society (${societyName}) to verify payment from buyer.`
                : `Awaiting buyer (${buyerName}) to initiate payment to ${societyName}.`}
            </span>
          </div>
        )}
      </div>
      )}

      {/* MODAL 1: Buyer Send Payment Modal (Online Instant vs Cash Voucher) */}
      {buyerModalOpen && (
        <div className="tracker-modal-overlay" onClick={() => setBuyerModalOpen(false)}>
          <div className="tracker-modal payment-method-modal" onClick={e => e.stopPropagation()}>
            <div className="tracker-modal-header">
              <div className="modal-title-with-badge">
                <h3>💳 Pay Society for Crop Order</h3>
                <span className="modal-crop-code">#{shortOrderId}</span>
              </div>
              <button className="tracker-modal-close" onClick={() => setBuyerModalOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handleBuyerSendPayment} className="tracker-modal-body">
              {/* Payment Mode Selector Tabs */}
              <div className="payment-mode-selector-grid">
                <button
                  type="button"
                  className={`mode-select-card ${buyerForm.paymentMode === 'online' ? 'active-online' : ''}`}
                  onClick={() => setBuyerForm({
                    ...buyerForm,
                    paymentMode: 'online',
                    paymentMethod: 'PhonePe / GPay UPI',
                    paymentRef: buyerForm.paymentRef.startsWith('CR-') ? `UPI-${Date.now().toString().slice(-8)}` : buyerForm.paymentRef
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
                  className={`mode-select-card ${buyerForm.paymentMode === 'cash' ? 'active-cash' : ''}`}
                  onClick={() => setBuyerForm({
                    ...buyerForm,
                    paymentMode: 'cash',
                    paymentMethod: 'Physical Cash Handover',
                    cashVoucher: `CR-B2S-${shortOrderId}`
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

              {/* Amount Display */}
              <div className="amount-display-box">
                <div className="amt-left">
                  <span className="amt-label">Payable Amount</span>
                  <span className="amt-crop-name">{cropRawName} ({quantity} {unit})</span>
                </div>
                <span className="amt-val">₹{order.totalPrice?.toLocaleString('en-IN')}</span>
              </div>

              {/* Online Mode Specific UI */}
              {buyerForm.paymentMode === 'online' ? (
                <div className="online-flow-container animate-fade-in">
                  <div className="instant-notice-banner">
                    <span className="instant-bolt">⚡</span>
                    <div>
                      <strong>Real-Time Direct Transfer (Auto-Verified)</strong>
                      <p>Funds credit directly to {societyName}'s registered account. Society does NOT need to manually click received — your order status will automatically update to paid!</p>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Select Online UPI App / Gateway *</label>
                    <div className="app-chips-row">
                      {['PhonePe UPI', 'Google Pay (GPay)', 'Paytm UPI', 'BHIM / Any UPI', 'Direct NetBanking'].map((app) => (
                        <button
                          key={app}
                          type="button"
                          className={`app-chip-btn ${buyerForm.paymentMethod === app ? 'chip-active' : ''}`}
                          onClick={() => setBuyerForm({ ...buyerForm, paymentMethod: app })}
                        >
                          {app.includes('PhonePe') && '🟣 '}
                          {app.includes('Google') && '🔵 '}
                          {app.includes('Paytm') && '🔷 '}
                          {app.includes('BHIM') && '🇮🇳 '}
                          {app.includes('NetBanking') && '🏛️ '}
                          {app}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Transaction ID / UPI Reference (UTR) *</label>
                    <input
                      type="text"
                      placeholder="e.g. UPI-984729184"
                      value={buyerForm.paymentRef}
                      onChange={e => setBuyerForm({ ...buyerForm, paymentRef: e.target.value })}
                      className="form-control font-mono"
                      required
                    />
                    <small className="help-text">Auto-generated for simulation, or enter your bank/UPI transaction reference number.</small>
                  </div>

                  <div className="form-group">
                    <label>Optional Transfer Remarks</label>
                    <input
                      type="text"
                      placeholder="e.g. Paid via PhonePe - KrushiBazaar crop lot"
                      value={buyerForm.notes}
                      onChange={e => setBuyerForm({ ...buyerForm, notes: e.target.value })}
                      className="form-control"
                    />
                  </div>
                </div>
              ) : (
                /* Cash Mode Specific UI */
                <div className="cash-flow-container animate-fade-in">
                  <div className="cash-voucher-slip">
                    <div className="slip-top-band">
                      <span className="slip-logo">🌾 KRUSHIBAZAAR CASH VOUCHER</span>
                      <span className="slip-badge">PHYSICAL HANDOVER</span>
                    </div>
                    <div className="slip-details-grid">
                      <div className="slip-col">
                        <label>VOUCHER #</label>
                        <code className="slip-code">{buyerForm.cashVoucher || `CR-B2S-${shortOrderId}`}</code>
                      </div>
                      <div className="slip-col">
                        <label>PAYEE</label>
                        <strong>{societyName}</strong>
                      </div>
                      <div className="slip-col">
                        <label>AMOUNT</label>
                        <strong className="text-amber">₹{order.totalPrice?.toLocaleString('en-IN')}</strong>
                      </div>
                    </div>
                    <p className="slip-disclaimer">
                      ℹ️ <strong>Physical Verification Required:</strong> Hand over physical currency to the authorized Society Cashier or Transporter. The Society will count notes in hand and confirm receipt to proceed.
                    </p>
                  </div>

                  <div className="form-group">
                    <label>Handover Method / Location *</label>
                    <select
                      value={buyerForm.cashLocation}
                      onChange={e => setBuyerForm({ ...buyerForm, cashLocation: e.target.value })}
                      className="form-control"
                    >
                      <option value="Society Mandi Office">Cash at Society Main Mandi Desk</option>
                      <option value="Cash on Delivery to Fleet Driver">Cash on Delivery (COD) to Designated Fleet Driver</option>
                      <option value="Authorized Cooperative Field Agent">Authorized Society Field Representative</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Cash Denomination & Handover Notes (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Handed 500x50 notes / Paid at Gate 2 Counter"
                      value={buyerForm.notes}
                      onChange={e => setBuyerForm({ ...buyerForm, notes: e.target.value })}
                      className="form-control"
                    />
                  </div>
                </div>
              )}

              <div className="tracker-modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setBuyerModalOpen(false)}>Cancel</button>
                <button
                  type="submit"
                  className={`btn ${buyerForm.paymentMode === 'online' ? 'btn-primary btn-online-submit' : 'btn-cash-submit'}`}
                  disabled={loading}
                >
                  {loading ? 'Processing...' : buyerForm.paymentMode === 'online' ? `⚡ Pay ₹${order.totalPrice?.toLocaleString('en-IN')} Instantly Online` : `💵 Record Physical Cash Handover`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Society Disburse Payment to Farmer Modal (Online Instant vs Cash Counter) */}
      {societyFarmerModalOpen && (
        <div className="tracker-modal-overlay" onClick={() => setSocietyFarmerModalOpen(false)}>
          <div className="tracker-modal payment-method-modal" onClick={e => e.stopPropagation()}>
            <div className="tracker-modal-header">
              <div className="modal-title-with-badge">
                <h3>💸 Disburse Crop Payout to Farmer</h3>
                <span className="modal-crop-code">#{shortOrderId}</span>
              </div>
              <button className="tracker-modal-close" onClick={() => setSocietyFarmerModalOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handleSocietyPayFarmer} className="tracker-modal-body">
              {/* Payment Mode Selector Tabs */}
              <div className="payment-mode-selector-grid">
                <button
                  type="button"
                  className={`mode-select-card ${societyFarmerForm.paymentMode === 'online' ? 'active-online' : ''}`}
                  onClick={() => setSocietyFarmerForm({
                    ...societyFarmerForm,
                    paymentMode: 'online',
                    paymentMethod: 'Direct DBT Bank Transfer',
                    paymentRef: societyFarmerForm.paymentRef.startsWith('CR-') ? `DBT-${Date.now().toString().slice(-8)}` : societyFarmerForm.paymentRef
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
                  className={`mode-select-card ${societyFarmerForm.paymentMode === 'cash' ? 'active-cash' : ''}`}
                  onClick={() => setSocietyFarmerForm({
                    ...societyFarmerForm,
                    paymentMode: 'cash',
                    paymentMethod: 'Mandi Counter Cash Payout',
                    cashVoucher: `CR-S2F-${shortOrderId}`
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

              {/* Amount Display */}
              <div className="amount-display-box">
                <div className="amt-left">
                  <span className="amt-label">Farmer Settlement Payout</span>
                  <span className="amt-crop-name">Recipient: {farmerName}</span>
                </div>
                <span className="amt-val">₹{order.totalPrice?.toLocaleString('en-IN')}</span>
              </div>

              {societyFarmerForm.paymentMode === 'online' ? (
                <div className="online-flow-container animate-fade-in">
                  <div className="instant-notice-banner">
                    <span className="instant-bolt">⚡</span>
                    <div>
                      <strong>Direct Bank / UPI Transfer (Auto-Completed)</strong>
                      <p>Credits directly into {farmerName}'s bank account. This transaction automatically completes immediately — no risk of being stuck if the farmer forgets or ignores clicking!</p>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Transfer Method *</label>
                    <select
                      value={societyFarmerForm.paymentMethod}
                      onChange={e => setSocietyFarmerForm({ ...societyFarmerForm, paymentMethod: e.target.value })}
                      className="form-control"
                      required
                    >
                      <option value="Direct DBT Bank Transfer">Direct DBT Bank Transfer</option>
                      <option value="IMPS / RTGS Instant Transfer">IMPS / RTGS Instant Transfer</option>
                      <option value="PhonePe / GPay UPI to Farmer">PhonePe / GPay UPI to Farmer</option>
                      <option value="Cooperative Society DBT Direct Credit">Cooperative Society DBT Direct Credit</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Disbursement Reference / UTR Number *</label>
                    <input
                      type="text"
                      placeholder="e.g. DBT-987654321"
                      value={societyFarmerForm.paymentRef}
                      onChange={e => setSocietyFarmerForm({ ...societyFarmerForm, paymentRef: e.target.value })}
                      className="form-control font-mono"
                      required
                    />
                    <small className="help-text">Bank transaction UTR or DBT reference number.</small>
                  </div>

                  <div className="form-group">
                    <label>Disbursement Notes / Ledger Voucher (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Payout ledger #392 / Verified DBT"
                      value={societyFarmerForm.notes}
                      onChange={e => setSocietyFarmerForm({ ...societyFarmerForm, notes: e.target.value })}
                      className="form-control"
                    />
                  </div>
                </div>
              ) : (
                <div className="cash-flow-container animate-fade-in">
                  <div className="cash-voucher-slip farmer-payout-slip">
                    <div className="slip-top-band">
                      <span className="slip-logo">🌾 MANDI CASH DISBURSAL VOUCHER</span>
                      <span className="slip-badge">COUNTER PAYOUT</span>
                    </div>
                    <div className="slip-details-grid">
                      <div className="slip-col">
                        <label>VOUCHER #</label>
                        <code className="slip-code">{societyFarmerForm.cashVoucher || `CR-S2F-${shortOrderId}`}</code>
                      </div>
                      <div className="slip-col">
                        <label>BENEFICIARY</label>
                        <strong>{farmerName}</strong>
                      </div>
                      <div className="slip-col">
                        <label>CASH AMOUNT</label>
                        <strong className="text-amber">₹{order.totalPrice?.toLocaleString('en-IN')}</strong>
                      </div>
                    </div>
                    <p className="slip-disclaimer">
                      ℹ️ <strong>Physical Cash Counter Handover:</strong> Hand over physical currency notes to {farmerName}. The farmer will count the currency and confirm receipt in hand to conclude the transaction.
                    </p>
                  </div>

                  <div className="form-group">
                    <label>Disbursal Counter Location *</label>
                    <input
                      type="text"
                      value={societyFarmerForm.cashLocation}
                      onChange={e => setSocietyFarmerForm({ ...societyFarmerForm, cashLocation: e.target.value })}
                      className="form-control"
                    />
                  </div>

                  <div className="form-group">
                    <label>Voucher Notes / Mandi Slip Details</label>
                    <input
                      type="text"
                      placeholder="e.g. Mandi Cash Counter #2 / Handed in person"
                      value={societyFarmerForm.notes}
                      onChange={e => setSocietyFarmerForm({ ...societyFarmerForm, notes: e.target.value })}
                      className="form-control"
                    />
                  </div>
                </div>
              )}

              <div className="tracker-modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setSocietyFarmerModalOpen(false)}>Cancel</button>
                <button
                  type="submit"
                  className={`btn ${societyFarmerForm.paymentMode === 'online' ? 'btn-primary btn-online-submit' : 'btn-cash-submit'}`}
                  disabled={loading}
                >
                  {loading ? 'Disbursing...' : societyFarmerForm.paymentMode === 'online' ? `⚡ Disburse ₹${order.totalPrice?.toLocaleString('en-IN')} Online Now` : `💵 Record Mandi Cash Payout`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Farmer Confirm Physical Cash Receipt Modal */}
      {farmerConfirmModalOpen && (
        <div className="tracker-modal-overlay" onClick={() => setFarmerConfirmModalOpen(false)}>
          <div className="tracker-modal" onClick={e => e.stopPropagation()}>
            <div className="tracker-modal-header">
              <div className="modal-title-with-badge">
                <h3>💵 Confirm Physical Cash Received in Hand</h3>
                <span className="modal-crop-code">#{shortOrderId}</span>
              </div>
              <button className="tracker-modal-close" onClick={() => setFarmerConfirmModalOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handleFarmerConfirmReceipt} className="tracker-modal-body">
              <div className="cash-voucher-slip farmer-payout-slip">
                <div className="slip-top-band">
                  <span className="slip-logo">🌾 CASH PAYOUT RECEIPT</span>
                  <span className="slip-badge">IN-HAND CONFIRMATION</span>
                </div>
                <div className="slip-details-grid">
                  <div className="slip-col">
                    <label>CASH VOUCHER #</label>
                    <code className="slip-code">{payment.farmerCashVoucher || payment.farmerPaymentRef || `CR-S2F-${shortOrderId}`}</code>
                  </div>
                  <div className="slip-col">
                    <label>DISBURSED BY</label>
                    <strong>{societyName}</strong>
                  </div>
                  <div className="slip-col">
                    <label>AMOUNT RECEIVED</label>
                    <strong className="text-amber" style={{ fontSize: '1.25rem' }}>₹{order.totalPrice?.toLocaleString('en-IN')}</strong>
                  </div>
                </div>
                <p className="slip-disclaimer">
                  Please verify that you have counted the full currency amount in hand from <strong>{societyName}</strong> for your crop <strong>{order.cropListingId?.cropName}</strong>.
                </p>
              </div>

              <div className="form-group">
                <label>Farmer Confirmation Remarks (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Physical cash counted and verified in hand at Mandi counter"
                  value={farmerNotes}
                  onChange={e => setFarmerNotes(e.target.value)}
                  className="form-control"
                />
              </div>

              <div className="tracker-modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setFarmerConfirmModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-cash-submit" disabled={loading}>
                  {loading ? 'Confirming...' : '💵 Yes, I Counted & Received the Cash in Hand'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Transaction Receipt Modal (View Receipt) */}
      {receiptModalOpen && (
        <div className="tracker-modal-overlay" onClick={() => setReceiptModalOpen(false)}>
          <div className="tracker-modal receipt-modal-card" onClick={e => e.stopPropagation()}>
            <div className="tracker-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.3rem' }}>🧾</span>
                <h3 style={{ margin: 0 }}>Official Transaction Receipt</h3>
              </div>
              <button className="tracker-modal-close" onClick={() => setReceiptModalOpen(false)}>&times;</button>
            </div>

            <div className="receipt-modal-body printable-document">
              {/* Receipt Branding & Reference */}
              <div className="receipt-brand-header">
                <div>
                  <h2 className="receipt-logo-text">🌾 KrushiBazaar</h2>
                  <p className="receipt-sub-text">Cooperative Agricultural Mandi & Escrow Settlement</p>
                </div>
                <div className="receipt-id-tag">
                  <span className="rcpt-num-label">Receipt #</span>
                  <span className="rcpt-num-val">{shortOrderId}</span>
                  <small>{orderDate.toLocaleDateString('en-IN')}</small>
                </div>
              </div>

              {/* Deal Summary Box */}
              <div className="receipt-deal-box">
                <div className="receipt-row-main">
                  <div>
                    <span className="rcpt-crop-title">{cropTitleFormatted}</span>
                    <span className="rcpt-grade-badge">Grade {cropGrade || 'A'}</span>
                  </div>
                  <div className="rcpt-total-price">₹{totalPrice.toLocaleString('en-IN')}</div>
                </div>

                <div className="receipt-grid-cols">
                  <div className="rcpt-col">
                    <label>Quantity</label>
                    <strong>{quantity} {unit}</strong>
                  </div>
                  <div className="rcpt-col">
                    <label>Rate / Unit</label>
                    <strong>₹{unitRate.toLocaleString('en-IN')}/{unit}</strong>
                  </div>
                  <div className="rcpt-col">
                    <label>Deal Value</label>
                    <strong className="text-green">₹{totalPrice.toLocaleString('en-IN')}</strong>
                  </div>
                </div>
              </div>

              {/* Three Party Participants */}
              <div className="receipt-section">
                <h4 className="receipt-section-title">Authorized Transaction Participants</h4>
                <div className="receipt-participants-grid">
                  <div className="rcpt-party-item">
                    <label>Supplying Farmer</label>
                    <span>{farmerName}</span>
                  </div>
                  <div className="rcpt-party-item">
                    <label>Facilitating Society</label>
                    <span>{societyName}</span>
                  </div>
                  <div className="rcpt-party-item">
                    <label>Purchasing Buyer</label>
                    <span>{buyerName}</span>
                  </div>
                </div>
              </div>

              {/* Dual Leg Payment Records */}
              <div className="receipt-section">
                <h4 className="receipt-section-title">Settlement Audit & Leg Verification</h4>
                <div className="receipt-legs-table">
                  <div className="rcpt-leg-row">
                    <div className="rcpt-leg-info">
                      <strong>Leg 1: Buyer ➔ Society Settlement</strong>
                      <small>UTR: {payment.buyerPaymentRef || 'Direct Transfer'} • Status: {buyerLegDone ? 'Confirmed' : 'Pending'}</small>
                    </div>
                    <div className="rcpt-leg-amt">₹{totalPrice.toLocaleString('en-IN')}</div>
                  </div>
                  <div className="rcpt-leg-row">
                    <div className="rcpt-leg-info">
                      <strong>Leg 2: Society ➔ Farmer Payout</strong>
                      <small>Ref: {payment.farmerPaymentRef || 'Cooperative Ledger'} • Status: {farmerLegDone ? 'Confirmed by Farmer' : step4Done ? 'Disbursed' : 'Pending'}</small>
                    </div>
                    <div className="rcpt-leg-amt">₹{totalPrice.toLocaleString('en-IN')}</div>
                  </div>
                </div>
              </div>

              {/* Status Verification Badge */}
              <div className="receipt-status-banner">
                <span className="rcpt-status-check">✓</span>
                <div>
                  <strong>Status: {isCompleted ? 'Transaction 100% Fulfilled & Verified' : 'In Progress'}</strong>
                  <p>Certified digital escrow audit trail registered on KrushiBazaar network.</p>
                </div>
              </div>
            </div>

            <div className="tracker-modal-actions no-print">
              <button type="button" className="btn btn-outline" onClick={() => setReceiptModalOpen(false)}>Close</button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.print()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                📥 Print / Save Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
