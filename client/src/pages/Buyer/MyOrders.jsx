import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import ThreePartyPaymentTracker from '../../components/common/ThreePartyPaymentTracker';

export default function MyOrders() {
  const { user, socket } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewOrderModal, setViewOrderModal] = useState(null);

  useEffect(() => {
    fetchOrders();

    if (!socket) return;

    const handleOrderUpdate = (updatedOrder) => {
      setOrders(prevOrders => {
        const exists = prevOrders.find(o => o._id === updatedOrder._id);
        if (exists) {
          return prevOrders.map(o => o._id === updatedOrder._id ? updatedOrder : o);
        }
        return [updatedOrder, ...prevOrders];
      });
    };

    socket.on('order_updated', handleOrderUpdate);
    return () => socket.off('order_updated', handleOrderUpdate);
  }, [socket]);

  const fetchOrders = async () => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/buyer`, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setOrders(data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div style={{ padding: '20px' }}>Loading orders...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div className="offers-page animate-fade-in" style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
      <h1 style={{ marginBottom: '24px' }}>My Orders & Payment Verification</h1>

      {orders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📦</div>
          <h3>No orders placed yet</h3>
          <p style={{ color: '#666', marginBottom: '20px' }}>Browse the marketplace and place an order with a society.</p>
          <Link to="/buyer/marketplace" className="btn btn-primary">Go to Marketplace</Link>
        </div>
      ) : (
        <div className="offers-list" style={{ display: 'grid', gap: '20px' }}>
          {orders.map(order => (
            <div key={order._id} className="card premium-card" style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '24px',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
              gap: '16px',
              background: '#ffffff'
            }}>
              {/* Header: Title, Grade, Order ID & Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid #f1f5f9', paddingBottom: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: '800', color: 'var(--text-primary, #0f172a)' }}>
                    {order.cropListingId?.cropName || 'Crop Order'}
                  </h3>
                  {order.cropListingId?.qualityGrade && (
                    <span style={{
                      background: '#f0fdf4',
                      color: '#166534',
                      border: '1px solid #bbf7d0',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontSize: '0.8rem',
                      fontWeight: '700'
                    }}>
                      Grade {order.cropListingId.qualityGrade}
                    </span>
                  )}
                  <span style={{ color: '#94a3b8', fontSize: '0.82rem', fontWeight: '600' }}>
                    #{order._id.slice(-6).toUpperCase()}
                  </span>
                </div>

                {/* Right: Quick Action Buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button 
                    className="btn btn-outline btn-sm" 
                    onClick={() => setViewOrderModal(order)}
                    style={{ fontSize: '0.82rem', padding: '6px 12px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '600' }}
                  >
                    <span>📋</span> Order Details
                  </button>
                  <Link 
                    to={`/buyer/payments-delivery?orderId=${order._id}`} 
                    className="btn btn-primary btn-sm" 
                    style={{ fontSize: '0.82rem', padding: '6px 14px', borderRadius: '8px', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '600' }}
                  >
                    <span>🚚</span> Track in Payments & Delivery
                  </Link>
                </div>
              </div>

              {/* Overview Strip: Society, Quantity, Date, Total Price & Leg Badges */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                background: '#f8fafc',
                padding: '12px 16px',
                borderRadius: '12px',
                border: '1px solid #f1f5f9'
              }}>
                {/* Meta details */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', fontSize: '0.88rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: '#64748b' }}>🏢 Society:</span>
                    <strong style={{ color: '#1e293b' }}>{order.societyId?.companyName || order.societyId?.name || 'Society'}</strong>
                  </div>
                  <span style={{ color: '#cbd5e1' }}>•</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: '#64748b' }}>📦 Quantity:</span>
                    <strong style={{ color: '#1e293b' }}>{order.quantity} {order.cropListingId?.unit || order.unit || 'Quintal'}</strong>
                  </div>
                  <span style={{ color: '#cbd5e1' }}>•</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: '#64748b' }}>🕒 Placed:</span>
                    <span style={{ color: '#475569', fontWeight: '500' }}>{new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </div>
                </div>

                {/* Total Value Pill & Pipeline Badges */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <div style={{
                    background: '#ecfdf5',
                    border: '1px solid #10b981',
                    padding: '5px 12px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#047857', textTransform: 'uppercase' }}>Total Value:</span>
                    <span style={{ fontSize: '1.05rem', fontWeight: '800', color: '#065f46' }}>₹{order.totalPrice?.toLocaleString('en-IN')}</span>
                  </div>

                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className={`badge ${['buyer_paid_society', 'completed'].includes(order.status) || order.paymentDetails?.buyerToSocietyStatus === 'received' ? 'badge-green' : 'badge-amber'}`} style={{ padding: '4px 10px', fontSize: '0.76rem', borderRadius: '6px', whiteSpace: 'nowrap' }}>
                      Buyer ➔ Society: {order.paymentDetails?.buyerToSocietyStatus === 'received' ? '✅ Paid' : order.paymentDetails?.buyerToSocietyStatus === 'sent' ? '⏳ Sent' : '⏳ Pending'}
                    </span>
                    <span className={`badge ${order.paymentDetails?.societyToFarmerStatus === 'received' ? 'badge-green' : order.paymentDetails?.societyToFarmerStatus === 'sent' ? 'badge-amber' : 'badge-gray'}`} style={{ padding: '4px 10px', fontSize: '0.76rem', borderRadius: '6px', whiteSpace: 'nowrap' }}>
                      Payment to Farmer: {order.paymentDetails?.societyToFarmerStatus === 'received' ? '✅ Done' : order.paymentDetails?.societyToFarmerStatus === 'sent' ? '📤 Sent' : '⏳ Not Done'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Embedded Three-Party Transparent Payment Tracker */}
              <div style={{ marginTop: '4px' }}>
                <ThreePartyPaymentTracker
                  order={order}
                  onUpdate={(updatedOrder) => {
                    setOrders(prev => prev.map(o => o._id === updatedOrder._id ? updatedOrder : o));
                  }}
                  compact={true}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {viewOrderModal && (
        <div className="modal-overlay" onClick={() => setViewOrderModal(null)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="modal-content printable-document" onClick={e => e.stopPropagation()} style={{ background: '#fff', padding: '30px', borderRadius: '16px', width: '90%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '15px' }}>
              <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#1e293b' }}>Order Details</h2>
              <button onClick={() => setViewOrderModal(null)} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>&times;</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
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

              {/* 3-Party Payment Tracker */}
              <div>
                <h4 style={{ margin: '0 0 10px 0', color: '#334155', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px' }}>Payment Status & Verification</h4>
                <ThreePartyPaymentTracker
                  order={viewOrderModal}
                  onUpdate={(updatedOrder) => {
                    setViewOrderModal(updatedOrder);
                    setOrders(prev => prev.map(o => o._id === updatedOrder._id ? updatedOrder : o));
                  }}
                />
              </div>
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
    </div>
  );
}
