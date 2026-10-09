import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';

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
      <h1 style={{ marginBottom: '24px' }}>My Orders</h1>

      {orders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📦</div>
          <h3>No orders placed yet</h3>
          <p style={{ color: '#666', marginBottom: '20px' }}>Browse the marketplace and place an order with a society.</p>
          <Link to="/buyer/marketplace" className="btn btn-primary">Go to Marketplace</Link>
        </div>
      ) : (
        <div className="offers-list" style={{ display: 'grid', gap: '16px' }}>
          {orders.map(order => (
            <div key={order._id} className="card premium-card" style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              padding: '24px',
              border: '1px solid rgba(230,230,235,0.8)',
              borderRadius: '1.2rem',
              boxShadow: '0 8px 24px rgba(0,0,0,0.03)',
              transition: 'transform 0.2s ease, box-shadow 0.2s ease'
            }}>
              <div className="offer-info" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <h3 style={{ margin: '0', fontSize: '1.4rem', fontWeight: '800', color: 'var(--text-primary)' }}>
                  {order.cropListingId?.cropName} {order.cropListingId?.qualityGrade ? `(Grade ${order.cropListingId.qualityGrade})` : ''}
                </h3>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '4px 8px', borderRadius: '6px', color: 'var(--accent)', fontSize: '0.85rem', fontWeight: '700' }}>Society</span>
                    <span style={{ fontWeight: '500' }}>{order.societyId?.name || 'Society'}</span>
                  </span>
                  <span style={{ color: 'var(--border-color)' }}>|</span>
                  <span>📦 {order.quantity} {order.cropListingId?.unit}</span>
                  <span style={{ color: 'var(--border-color)' }}>|</span>
                  <span>🕒 {new Date(order.createdAt).toLocaleDateString('en-IN')}</span>
                </div>
                
                <div style={{ 
                  marginTop: '12px', 
                  background: 'rgba(34, 197, 94, 0.05)', 
                  padding: '12px 20px', 
                  borderRadius: '12px', 
                  border: '1px dashed rgba(34, 197, 94, 0.3)',
                  display: 'inline-block',
                  alignSelf: 'flex-start'
                }}>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--green-800)' }}>
                    <strong>Total Order Value:</strong> <span style={{ fontSize: '1.3rem', fontWeight: '800', marginLeft: '6px', color: 'var(--green-700)' }}>₹{order.totalPrice?.toLocaleString('en-IN')}</span>
                  </p>
                </div>

                {order.transportationDetails && order.transportationDetails.partnerName && (
                  <div style={{ 
                    marginTop: '12px', 
                    background: '#f8fafc', 
                    padding: '12px 16px', 
                    borderRadius: '8px', 
                    border: '1px solid #e2e8f0',
                    fontSize: '0.9rem'
                  }}>
                    <h4 style={{ margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '6px', color: '#334155' }}>
                      🚛 Transport Details Assigned
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', color: '#475569' }}>
                      <div><strong>Partner:</strong> {order.transportationDetails.partnerName}</div>
                      <div><strong>Vehicle:</strong> {order.transportationDetails.vehicleNumber}</div>
                      <div><strong>Driver:</strong> {order.transportationDetails.driverContact}</div>
                      {order.transportationDetails.estimatedDelivery && (
                        <div><strong>Est. Delivery:</strong> {new Date(order.transportationDetails.estimatedDelivery).toLocaleDateString('en-IN')}</div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="offer-actions" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '16px', minWidth: '150px' }}>
                <span className={`badge ${
                    ['placed', 'society_accepted'].includes(order.status) ? 'badge-amber' : 
                    ['transport_assigned', 'in_transit'].includes(order.status) ? 'badge-blue' :
                    ['delivered', 'buyer_paid_society', 'completed'].includes(order.status) ? 'badge-green' : 'badge-gray'
                  }`} style={{ padding: '8px 16px', fontSize: '0.85rem', letterSpacing: '0.5px' }}>
                    {order.status.toUpperCase().replace(/_/g, ' ')}
                </span>
                
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-outline btn-sm" onClick={() => setViewOrderModal(order)}>📋 Details</button>
                  <Link to={`/track/${order._id}`} className="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer">📍 Track</Link>
                </div>

                {['delivered', 'buyer_paid_society', 'completed'].includes(order.status) && (
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '10px' }}>
                    <p style={{ fontSize: '0.9rem', color: 'var(--green-700)', fontWeight: '700', margin: 0, background: 'rgba(34, 197, 94, 0.1)', padding: '4px 12px', borderRadius: '50px' }}>
                      Order Delivered! 🎉
                    </p>
                  </div>
                )}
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
                        <strong style={{ textAlign: 'right' }}>{viewOrderModal.deliveryAddress}<br/>{viewOrderModal.taluka ? `${viewOrderModal.taluka}, ` : ''}{viewOrderModal.district}, {viewOrderModal.state} - {viewOrderModal.pincode}</strong>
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
