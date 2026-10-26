import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Link, useSearchParams } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import ThreePartyPaymentTracker from '../components/common/ThreePartyPaymentTracker';
import './Transactions.css';

export default function Transactions() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const targetOrderId = searchParams.get('orderId');
  const targetListingId = searchParams.get('listingId');
  const targetTxnId = searchParams.get('txnId');

  const [transactions, setTransactions] = useState([]);
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState(user?.role === 'farmer' ? 'society_orders' : 'direct_txns');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [receiptModal, setReceiptModal] = useState(null);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const [txnRes, ordersRes] = await Promise.allSettled([
        axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/offers/transactions`, config),
        user.role === 'farmer' 
          ? axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/farmer`, config)
          : Promise.resolve({ data: [] })
      ]);

      if (txnRes.status === 'fulfilled') setTransactions(txnRes.value.data || []);
      if (ordersRes.status === 'fulfilled') setOrders(ordersRes.value.data || []);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.message || 'Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  // Match helpers for deep-linked transaction
  const isOrderMatch = (order) => {
    if (targetOrderId && order._id?.toString() === targetOrderId.toString()) return true;
    if (targetListingId) {
      const listingId = (order.cropListingId?._id || order.cropListingId)?.toString();
      if (listingId === targetListingId.toString()) return true;
    }
    return false;
  };

  const isTxnMatch = (txn) => {
    if (targetTxnId && txn._id?.toString() === targetTxnId.toString()) return true;
    if (targetListingId) {
      const listingId = (txn.listingId?._id || txn.listingId)?.toString();
      if (listingId === targetListingId.toString()) return true;
    }
    return false;
  };

  // Sync active tab with deep link parameters
  useEffect(() => {
    if (targetTxnId) {
      setActiveTab('direct_txns');
    } else if (targetOrderId) {
      setActiveTab('society_orders');
    } else if (targetListingId && (orders.length > 0 || transactions.length > 0)) {
      const matchInOrders = orders.some(isOrderMatch);
      const matchInTxns = transactions.some(isTxnMatch);
      if (matchInTxns && !matchInOrders) {
        setActiveTab('direct_txns');
      } else {
        setActiveTab('society_orders');
      }
    }
  }, [targetOrderId, targetListingId, targetTxnId, orders, transactions]);

  // Smooth scroll to targeted order / transaction
  useEffect(() => {
    if (!loading && (targetOrderId || targetListingId || targetTxnId)) {
      const timer = setTimeout(() => {
        let el = null;
        if (targetOrderId) el = document.getElementById(`order-${targetOrderId}`);
        if (!el && targetListingId) el = document.querySelector(`[data-listing-id="${targetListingId}"]`);
        if (!el && targetTxnId) el = document.getElementById(`txn-${targetTxnId}`);

        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [loading, targetOrderId, targetListingId, targetTxnId, activeTab]);

  if (loading) return <div style={{ padding: '20px' }}>Loading transactions...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  const hasActiveFilter = Boolean(targetOrderId || targetListingId || targetTxnId);

  // Identify matched crop name for clear notification banner
  let matchedCropName = '';
  if (hasActiveFilter) {
    const matchedOrder = orders.find(isOrderMatch);
    if (matchedOrder) {
      matchedCropName = matchedOrder.cropListingId?.cropName || '';
    } else {
      const matchedTxn = transactions.find(isTxnMatch);
      if (matchedTxn) {
        matchedCropName = matchedTxn.listingId?.cropName || '';
      }
    }
  }

  const matchingOrders = hasActiveFilter ? orders.filter(isOrderMatch) : [];
  const displayOrders = (hasActiveFilter && matchingOrders.length > 0) ? matchingOrders : orders;

  const matchingTransactions = hasActiveFilter ? transactions.filter(isTxnMatch) : [];
  const displayTransactions = (hasActiveFilter && matchingTransactions.length > 0) ? matchingTransactions : transactions;

  return (
    <div className="transactions-page animate-fade-in">
      <div className="transactions-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <h1>Payment & Transaction History</h1>
        {user.role !== 'farmer' && (
          <Link 
            to={user.role === 'society' ? '/society/payments-delivery' : '/buyer/payments-delivery'} 
            className="btn btn-primary" 
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', borderRadius: '24px', padding: '8px 18px', textDecoration: 'none' }}
          >
            🚚 Open Payments & Delivery Portal ➔
          </Link>
        )}
      </div>

      {/* Target Payment Filter Banner */}
      {hasActiveFilter && (
        <div style={{
          background: 'linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)',
          border: '1.5px solid #86efac',
          borderRadius: '14px',
          padding: '16px 20px',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          boxShadow: '0 4px 12px rgba(16, 185, 129, 0.08)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: '#10b981',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.25rem',
              flexShrink: 0,
              boxShadow: '0 2px 6px rgba(16, 185, 129, 0.35)'
            }}>
              💳
            </div>
            <div>
              <div style={{ fontWeight: '700', color: '#065f46', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span>Selected Crop Payment Details</span>
                {matchedCropName && (
                  <span style={{
                    background: '#d1fae5',
                    color: '#047857',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: '6px',
                    border: '1px solid #a7f3d0'
                  }}>
                    {matchedCropName}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.84rem', color: '#047857', marginTop: '3px' }}>
                {targetOrderId && `Order ID: #${targetOrderId.slice(-8).toUpperCase()}`}
                {targetOrderId && targetListingId && ' • '}
                {targetListingId && `Listing ID: #${targetListingId.slice(-8).toUpperCase()}`}
                {targetTxnId && `Transaction ID: #${targetTxnId.slice(-8).toUpperCase()}`}
                {matchingOrders.length === 0 && matchingTransactions.length === 0 && ' (No direct ID match found — displaying full history below)'}
              </div>
            </div>
          </div>
          <button
            onClick={() => setSearchParams({})}
            style={{
              background: '#ffffff',
              border: '1.5px solid #10b981',
              color: '#065f46',
              padding: '7px 16px',
              borderRadius: '8px',
              fontWeight: '600',
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              transition: 'all 0.15s ease'
            }}
          >
            ✕ Show All Payments ({user.role === 'farmer' ? `${orders.length} Orders` : `${transactions.length} Deals`})
          </button>
        </div>
      )}

      {user.role === 'farmer' && (
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
          <button
            className={`btn ${activeTab === 'society_orders' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveTab('society_orders')}
            style={{ borderRadius: '24px', padding: '8px 20px' }}
          >
            🏢 3-Party Society Payouts ({hasActiveFilter && matchingOrders.length > 0 ? `${matchingOrders.length} of ${orders.length}` : orders.length})
          </button>
          <button
            className={`btn ${activeTab === 'direct_txns' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveTab('direct_txns')}
            style={{ borderRadius: '24px', padding: '8px 20px' }}
          >
            🤝 Direct P2P Deals ({hasActiveFilter && matchingTransactions.length > 0 ? `${matchingTransactions.length} of ${transactions.length}` : transactions.length})
          </button>
        </div>
      )}

      {/* Society 3-Party Orders Tab */}
      {activeTab === 'society_orders' && user.role === 'farmer' && (
        <div className="society-orders-section" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {displayOrders.length === 0 ? (
            <div className="txn-empty">
              <div className="txn-empty-icon">🌾</div>
              <h3>No crop purchase orders found</h3>
              <p>When a buyer purchases your crop from the society, the 3-party payment pipeline will appear here for you to verify and confirm receipt.</p>
              {hasActiveFilter && (
                <button
                  onClick={() => setSearchParams({})}
                  className="btn btn-outline"
                  style={{ marginTop: '12px' }}
                >
                  Clear Filter & View All Orders
                </button>
              )}
            </div>
          ) : (
            displayOrders.map(order => {
              const isMatch = isOrderMatch(order);
              return (
                <div 
                  key={order._id} 
                  id={`order-${order._id}`}
                  data-listing-id={(order.cropListingId?._id || order.cropListingId)?.toString()}
                  style={{ 
                    background: '#fff', 
                    borderRadius: '16px', 
                    border: isMatch ? '2px solid #10b981' : '1px solid #e2e8f0', 
                    padding: '20px', 
                    boxShadow: isMatch 
                      ? '0 0 0 4px rgba(16, 185, 129, 0.18), 0 10px 25px rgba(0,0,0,0.08)' 
                      : '0 4px 15px rgba(0,0,0,0.03)',
                    position: 'relative',
                    transition: 'all 0.25s ease'
                  }}
                >
                  {isMatch && (
                    <div style={{
                      position: 'absolute',
                      top: '-12px',
                      right: '24px',
                      background: '#10b981',
                      color: '#ffffff',
                      fontSize: '0.78rem',
                      fontWeight: '700',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      boxShadow: '0 2px 6px rgba(16, 185, 129, 0.4)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      zIndex: 2
                    }}>
                      <span>✓</span> Selected Payment Transaction
                    </div>
                  )}
                  <ThreePartyPaymentTracker
                    order={order}
                    onUpdate={(updatedOrder) => {
                      setOrders(prev => prev.map(o => o._id === updatedOrder._id ? updatedOrder : o));
                    }}
                  />
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Direct Transactions Tab */}
      {activeTab === 'direct_txns' && (
        displayTransactions.length === 0 ? (
          <div className="txn-empty">
            <div className="txn-empty-icon">💳</div>
            <h3>No transactions found</h3>
            <p>Completed deals will appear here once an offer is accepted.</p>
            {hasActiveFilter && (
              <button
                onClick={() => setSearchParams({})}
                className="btn btn-outline"
                style={{ marginTop: '12px' }}
              >
                Clear Filter & View All Deals
              </button>
            )}
          </div>
        ) : (
          <div className="transactions-list">
            {displayTransactions.map(txn => {
              const isMatch = isTxnMatch(txn);
              return (
                <div 
                  key={txn._id} 
                  id={`txn-${txn._id}`}
                  data-listing-id={(txn.listingId?._id || txn.listingId)?.toString()}
                  className="txn-card"
                  style={{
                    border: isMatch ? '2px solid #10b981' : undefined,
                    boxShadow: isMatch ? '0 0 0 4px rgba(16, 185, 129, 0.18), 0 10px 25px rgba(0,0,0,0.08)' : undefined,
                    position: 'relative'
                  }}
                >
                  {isMatch && (
                    <div style={{
                      position: 'absolute',
                      top: '-10px',
                      right: '20px',
                      background: '#10b981',
                      color: '#ffffff',
                      fontSize: '0.75rem',
                      fontWeight: '700',
                      padding: '3px 10px',
                      borderRadius: '10px',
                      boxShadow: '0 2px 6px rgba(16, 185, 129, 0.4)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      zIndex: 2
                    }}>
                      <span>✓</span> Selected Transaction
                    </div>
                  )}
                  
                  <div className="txn-header">
                    <div className="txn-title-section">
                      <h3>{txn.listingId?.cropName}</h3>
                      {user.role === 'farmer' ? (
                        <p className="txn-counterparty">Sold to: <strong>{txn.buyerId?.fullName} {txn.buyerId?.companyName ? `(${txn.buyerId.companyName})` : ''}</strong></p>
                      ) : (
                        <p className="txn-counterparty">Bought from: <strong>{txn.farmerId?.fullName}</strong></p>
                      )}
                    </div>
                    <div className="txn-status-badge">
                      COMPLETED
                    </div>
                  </div>

                  <div className="txn-body">
                    <div className="txn-data-group">
                      <span className="txn-label">Final Deal Price</span>
                      <span className="txn-value highlight">₹{txn.finalPrice}/{txn.listingId?.unit}</span>
                    </div>
                    
                    <div className="txn-data-group">
                      <span className="txn-label">Quantity</span>
                      <span className="txn-value">{txn.quantity} {txn.listingId?.unit}</span>
                    </div>

                    <div className="txn-data-group">
                      <span className="txn-label">Total Value</span>
                      <span className="txn-value total">₹{txn.totalAmount ? txn.totalAmount.toLocaleString('en-IN') : 0}</span>
                    </div>
                  </div>

                  <div className="txn-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '6px'}}><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                      {new Date(txn.dealDate).toLocaleDateString('en-IN')} at {new Date(txn.dealDate).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <button 
                      className="btn btn-outline btn-sm" 
                      onClick={() => setReceiptModal(txn)}
                      style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
                    >
                      🧾 View Receipt
                    </button>
                  </div>

                </div>
              );
            })}
          </div>
        )
      )}

      {/* Invoice Modal */}
      {receiptModal && (
        <div className="modal-overlay" onClick={() => setReceiptModal(null)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="modal-content animate-fade-in-up" onClick={e => e.stopPropagation()} style={{ background: '#fff', padding: '0', borderRadius: '12px', width: '90%', maxWidth: '500px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', overflow: 'hidden' }}>
            
            {/* Invoice Header */}
            <div style={{ background: 'var(--primary)', color: 'white', padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h2 style={{ margin: '0 0 8px 0', fontSize: '1.5rem', fontWeight: 'bold' }}>KrushiBazaar</h2>
                <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>Official Digital Receipt</div>
              </div>
              <button onClick={() => setReceiptModal(null)} style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '1.5rem', cursor: 'pointer', padding: 0 }}>&times;</button>
            </div>

            <div style={{ padding: '24px' }}>
              {/* Meta Info & QR Code */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px dashed #e2e8f0' }}>
                <div>
                  <div style={{ color: '#64748b', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Transaction ID</div>
                  <strong style={{ color: '#334155', fontFamily: 'monospace', fontSize: '1.1rem', display: 'block', marginBottom: '8px' }}>
                    TXN-{receiptModal._id.substring(receiptModal._id.length - 8).toUpperCase()}
                  </strong>
                  <div style={{ color: '#64748b', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Date & Time</div>
                  <strong style={{ color: '#334155' }}>
                    {new Date(receiptModal.dealDate).toLocaleDateString('en-IN')}
                  </strong>
                </div>
                <div style={{ textAlign: 'right', padding: '4px', background: 'white', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <QRCodeCanvas 
                    value={`${window.location.origin}/traceability/${receiptModal._id}`} 
                    size={80} 
                    level={"H"} 
                    includeMargin={true}
                  />
                  <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px', textAlign: 'center' }}>Scan to Verify</div>
                </div>
              </div>

              {/* Counterparty Info */}
              <div style={{ marginBottom: '24px', background: '#f8fafc', padding: '16px', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '4px' }}>
                  {user.role === 'farmer' ? 'Billed To (Buyer):' : 'Paid To (Seller):'}
                </div>
                <strong style={{ fontSize: '1.1rem', color: '#1e293b' }}>
                  {user.role === 'farmer' ? (receiptModal.buyerId?.fullName || 'Buyer') : (receiptModal.farmerId?.fullName || 'Seller')}
                </strong>
              </div>

              {/* Line Items */}
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '24px' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                    <th style={{ textAlign: 'left', padding: '8px 0', color: '#64748b', fontSize: '0.9rem' }}>Description</th>
                    <th style={{ textAlign: 'right', padding: '8px 0', color: '#64748b', fontSize: '0.9rem' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ padding: '16px 0', borderBottom: '1px solid #f1f5f9' }}>
                      <strong style={{ display: 'block', color: '#334155' }}>{receiptModal.listingId?.cropName}</strong>
                      <span style={{ color: '#64748b', fontSize: '0.9rem' }}>
                        {receiptModal.quantity} {receiptModal.listingId?.unit} @ ₹{receiptModal.finalPrice}/{receiptModal.listingId?.unit}
                      </span>
                    </td>
                    <td style={{ padding: '16px 0', textAlign: 'right', borderBottom: '1px solid #f1f5f9', fontWeight: '500', color: '#334155' }}>
                      ₹{receiptModal.totalAmount?.toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '16px 0', color: '#64748b' }}>Platform Fee / Taxes</td>
                    <td style={{ padding: '16px 0', textAlign: 'right', color: '#64748b' }}>₹0</td>
                  </tr>
                </tbody>
              </table>

              {/* Total */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f0fdf4', padding: '20px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                <div style={{ color: '#166534', fontWeight: 'bold', fontSize: '1.1rem' }}>Total Paid</div>
                <div style={{ color: '#166534', fontWeight: '900', fontSize: '1.5rem' }}>
                  ₹{receiptModal.totalAmount?.toLocaleString('en-IN')}
                </div>
              </div>

              {/* Actions */}
              <div style={{ marginTop: '24px', display: 'flex', gap: '12px', justifyContent: 'center' }}>
                <button className="btn btn-primary" onClick={() => window.print()} style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
                  📥 Download PDF
                </button>
                <button className="btn btn-outline" onClick={() => setReceiptModal(null)} style={{ flex: 1 }}>
                  Close
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
