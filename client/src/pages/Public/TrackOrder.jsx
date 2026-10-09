import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';

export default function TrackOrder() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders/${id}/track`);
        setOrder(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to find this tracking ID.');
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id]);

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f8fafc' }}>
      <div className="spinner" style={{ width: '50px', height: '50px', borderWidth: '4px', borderTopColor: '#3b82f6' }}></div>
    </div>
  );

  if (error) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#f8fafc', padding: '20px' }}>
      <h1 style={{ fontSize: '4rem', margin: 0 }}>📍</h1>
      <h2>Tracking Link Invalid</h2>
      <p style={{ color: '#64748b', marginBottom: '20px' }}>{error}</p>
      <Link to="/" className="btn btn-primary">Return Home</Link>
    </div>
  );

  // Status mapping for progress bar
  const statusSteps = [
    { key: 'placed', label: 'Order Placed', icon: '📝' },
    { key: 'society_accepted', label: 'Society Processing', icon: '⚙️' },
    { key: 'transport_assigned', label: 'Transport Assigned', icon: '🚛' },
    { key: 'in_transit', label: 'Out for Delivery', icon: '📦' },
    { key: 'delivered', label: 'Delivered', icon: '✅' }
  ];

  // Some statuses are logically equivalent for tracking (e.g. buyer_paid_society or completed means delivered)
  let currentStatusIndex = statusSteps.findIndex(s => s.key === order.status);
  
  // Handle statuses past 'delivered'
  if (['buyer_paid_society', 'completed'].includes(order.status)) {
    currentStatusIndex = 4;
  }

  // Handle cancelled statuses
  if (['society_rejected', 'cancelled'].includes(order.status)) {
    currentStatusIndex = -1;
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', padding: '40px 20px', fontFamily: 'var(--font-body)' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h1 style={{ margin: '0 0 10px 0', color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            <span style={{ fontSize: '2rem' }}>📍</span> Live Logistics Tracking
          </h1>
          <p style={{ color: '#475569', fontSize: '1.1rem' }}>Tracking ID: <strong style={{ color: '#1e293b' }}>{order._id}</strong></p>
        </div>

        <div className="card" style={{ padding: '30px', borderRadius: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', marginBottom: '30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px', marginBottom: '30px', paddingBottom: '20px', borderBottom: '1px solid #e2e8f0' }}>
            <div>
              <p style={{ margin: '0 0 5px 0', color: '#64748b', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Item</p>
              <h3 style={{ margin: 0, color: '#0f172a' }}>{order.cropListing?.cropName} {order.cropListing?.qualityGrade ? `(Grade ${order.cropListing.qualityGrade})` : ''}</h3>
              <p style={{ margin: '4px 0 0 0', color: '#475569', fontWeight: 'bold' }}>{order.quantity} {order.unit}</p>
            </div>
            
            <div style={{ textAlign: 'right' }}>
              <p style={{ margin: '0 0 5px 0', color: '#64748b', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Shipping Destination</p>
              <h4 style={{ margin: 0, color: '#0f172a' }}>{order.district}, {order.state}</h4>
              <p style={{ margin: '4px 0 0 0', color: '#475569' }}>Receiver: {order.buyer.name}</p>
            </div>
          </div>

          {currentStatusIndex === -1 ? (
            <div style={{ textAlign: 'center', padding: '40px', background: '#fef2f2', borderRadius: '12px', border: '1px solid #fecaca' }}>
              <h2 style={{ color: '#b91c1c', margin: '0 0 10px 0' }}>Order Cancelled</h2>
              <p style={{ color: '#7f1d1d', margin: 0 }}>This order has been cancelled or rejected and is no longer being processed.</p>
            </div>
          ) : (
            <div className="tracking-timeline" style={{ position: 'relative', margin: '40px 0 20px 0', display: 'flex', justifyContent: 'space-between' }}>
              {/* Progress Line Background */}
              <div style={{ position: 'absolute', top: '24px', left: '10%', right: '10%', height: '4px', background: '#e2e8f0', zIndex: 1 }}></div>
              
              {/* Progress Line Active */}
              <div style={{ 
                position: 'absolute', 
                top: '24px', 
                left: '10%', 
                width: `${(currentStatusIndex / 4) * 80}%`, 
                height: '4px', 
                background: '#3b82f6', 
                zIndex: 2,
                transition: 'width 1s ease-in-out'
              }}></div>

              {statusSteps.map((step, index) => {
                const isActive = index <= currentStatusIndex;
                const isCurrent = index === currentStatusIndex;
                
                return (
                  <div key={step.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 3, width: '20%' }}>
                    <div style={{ 
                      width: '52px', 
                      height: '52px', 
                      borderRadius: '50%', 
                      background: isActive ? '#3b82f6' : '#fff',
                      border: `4px solid ${isActive ? '#3b82f6' : '#cbd5e1'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.5rem',
                      boxShadow: isCurrent ? '0 0 0 8px rgba(59, 130, 246, 0.2)' : 'none',
                      transition: 'all 0.3s ease'
                    }}>
                      {step.icon}
                    </div>
                    <div style={{ 
                      marginTop: '12px', 
                      fontSize: '0.85rem', 
                      fontWeight: isActive ? 'bold' : 'normal',
                      color: isActive ? '#0f172a' : '#94a3b8',
                      textAlign: 'center',
                      maxWidth: '100px'
                    }}>
                      {step.label}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {order.transportationDetails?.partnerName && currentStatusIndex >= 2 && currentStatusIndex !== -1 && (
          <div className="card" style={{ padding: '24px', borderRadius: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', border: '1px solid #e2e8f0' }}>
            <h3 style={{ margin: '0 0 15px 0', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px' }}>
              🚛 Transport Details
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              <div>
                <p style={{ margin: '0 0 4px 0', color: '#64748b', fontSize: '0.85rem' }}>Logistics Partner</p>
                <p style={{ margin: 0, fontWeight: 'bold', color: '#0f172a' }}>{order.transportationDetails.partnerName}</p>
              </div>
              <div>
                <p style={{ margin: '0 0 4px 0', color: '#64748b', fontSize: '0.85rem' }}>Vehicle Number</p>
                <p style={{ margin: 0, fontWeight: 'bold', color: '#0f172a' }}>{order.transportationDetails.vehicleNumber}</p>
              </div>
              <div>
                <p style={{ margin: '0 0 4px 0', color: '#64748b', fontSize: '0.85rem' }}>Driver Contact</p>
                <p style={{ margin: 0, fontWeight: 'bold', color: '#0f172a' }}>{order.transportationDetails.driverContact}</p>
              </div>
              <div>
                <p style={{ margin: '0 0 4px 0', color: '#64748b', fontSize: '0.85rem' }}>Est. Delivery</p>
                <p style={{ margin: 0, fontWeight: 'bold', color: '#0f172a' }}>
                  {order.transportationDetails.estimatedDelivery ? new Date(order.transportationDetails.estimatedDelivery).toLocaleDateString('en-IN') : 'Pending'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
