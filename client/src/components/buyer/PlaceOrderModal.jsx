import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';

export default function PlaceOrderModal({ listing, onClose, onSuccess }) {
  const { user } = useAuth();
  const [quantity, setQuantity] = useState(listing.quantity || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Delivery & Logistics state
  const [deliveryType, setDeliveryType] = useState('Delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [district, setDistrict] = useState(listing.societyId?.district || 'Amravati');
  const [taluka, setTaluka] = useState('');
  const [pincode, setPincode] = useState('');
  const [preferredDeliveryDate, setPreferredDeliveryDate] = useState('');
  const [receiverName, setReceiverName] = useState(user?.companyName || user?.name || '');
  const [receiverMobile, setReceiverMobile] = useState(user?.mobileNumber || '');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Online');

  const expectedPrice = listing.expectedPrice || 0;
  const numQty = Number(quantity) || 0;
  const totalPrice = numQty * expectedPrice;

  // Body scroll lock and Escape key handling
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!quantity || numQty <= 0) {
      setError('Please enter a valid quantity.');
      return;
    }
    if (numQty > listing.quantity) {
      setError(`Cannot order more than available lot (${listing.quantity} ${listing.unit})`);
      return;
    }
    if (!paymentMethod) {
      setError('Please select a payment method.');
      return;
    }

    try {
      setLoading(true);
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders`, {
        cropListingId: listing._id,
        quantity: numQty,
        unit: listing.unit,
        totalPrice: totalPrice,
        deliveryType,
        deliveryAddress: deliveryType === 'Self Pickup' ? (listing.warehouseLocation?.address || 'Society Warehouse Pickup') : deliveryAddress,
        state,
        district,
        taluka,
        pincode,
        preferredDeliveryDate,
        receiverName,
        receiverMobile,
        specialInstructions,
        paymentMethod
      }, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const modalElement = (
    <div 
      className="universal-modal-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999999,
        padding: '20px',
        overflowY: 'auto',
        boxSizing: 'border-box'
      }}
    >
      <div 
        className="universal-modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '580px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '28px 24px',
          borderRadius: '20px',
          background: '#ffffff',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(226, 232, 240, 0.8)',
          position: 'relative',
          boxSizing: 'border-box'
        }}
      >
        {/* Top Close Button */}
        <button 
          type="button" 
          onClick={onClose}
          style={{ 
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: '#f1f5f9', 
            border: 'none', 
            width: '34px', 
            height: '34px', 
            borderRadius: '50%', 
            fontSize: '1.3rem', 
            cursor: 'pointer', 
            color: '#64748b', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            lineHeight: 1,
            transition: 'background 0.15s ease',
            zIndex: 10
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#e2e8f0'}
          onMouseLeave={e => e.currentTarget.style.background = '#f1f5f9'}
        >
          ×
        </button>

        {/* Modal Header */}
        <div style={{ textAlign: 'left', marginBottom: '20px', paddingRight: '40px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#ecfdf5', color: '#065f46', padding: '4px 12px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, marginBottom: '6px' }}>
            🛒 VERIFIED WAREHOUSE PURCHASE
          </div>
          <h2 style={{ margin: 0, color: '#0f172a', fontSize: '1.35rem', fontWeight: 800 }}>
            Place Order with Society
          </h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.85rem' }}>
            Society: <strong style={{ color: '#334155' }}>{listing.societyId?.companyName || listing.societyId?.name || 'Assigned Cooperative Society'}</strong>
          </p>
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px 14px', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '16px', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>⚠️</span> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'left' }}>
          
          {/* Produce & Lot Summary Card */}
          <div style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)', padding: '16px', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a', fontWeight: 700 }}>
                  {listing.cropName} {listing.cropVariety && `(${listing.cropVariety})`}
                </h3>
                <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '2px' }}>
                  {listing.packagingDetails?.batchNumber && `Lot ID: #${listing.packagingDetails.batchNumber} • `}
                  Location: {listing.societyId?.district || 'Akola'}, Maharashtra
                </div>
              </div>
              {listing.qualityGrade && (
                <span style={{ background: '#dbeafe', color: '#1e40af', padding: '3px 10px', borderRadius: '12px', fontSize: '0.78rem', fontWeight: 700 }}>
                  Grade {listing.qualityGrade}
                </span>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', paddingTop: '10px', borderTop: '1px dashed #cbd5e1', fontSize: '0.85rem' }}>
              <div>
                <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 600 }}>Available Stock</span>
                <strong style={{ color: '#0f172a', fontSize: '1rem' }}>{listing.quantity} {listing.unit}</strong>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 600 }}>Society Price</span>
                <strong style={{ color: '#16a34a', fontSize: '1rem' }}>₹{expectedPrice.toLocaleString('en-IN')}/{listing.unit}</strong>
              </div>
            </div>
          </div>

          {/* Quantity & Live Amount Calculation */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155' }}>
                  Order Quantity ({listing.unit}) *
                </label>
                <button
                  type="button"
                  onClick={() => setQuantity(listing.quantity)}
                  style={{ background: 'transparent', border: 'none', color: '#2563eb', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                >
                  Order Full Lot
                </button>
              </div>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                min="1"
                max={listing.quantity}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '1rem', fontWeight: 600, color: '#0f172a', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                Total Order Value (₹)
              </label>
              <div style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', background: '#ecfdf5', border: '1.5px solid #86efac', color: '#065f46', fontSize: '1.15rem', fontWeight: 800, boxSizing: 'border-box' }}>
                ₹{totalPrice.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {/* Delivery Method Selection Toggle */}
          <div>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#334155', marginBottom: '8px' }}>
              Logistics & Delivery Method *
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div 
                onClick={() => setDeliveryType('Delivery')}
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  border: `2px solid ${deliveryType === 'Delivery' ? '#16a34a' : '#e2e8f0'}`,
                  background: deliveryType === 'Delivery' ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: deliveryType === 'Delivery' ? '#15803d' : '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>🚚</span> Society Delivery
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                  Society arranges direct transport to your address
                </div>
              </div>

              <div 
                onClick={() => setDeliveryType('Self Pickup')}
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  border: `2px solid ${deliveryType === 'Self Pickup' ? '#16a34a' : '#e2e8f0'}`,
                  background: deliveryType === 'Self Pickup' ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: deliveryType === 'Self Pickup' ? '#15803d' : '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>🏬</span> Self Pickup
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                  Pick up harvest directly from Society Depot
                </div>
              </div>
            </div>
          </div>

          {/* Conditional Delivery Address Inputs */}
          {deliveryType === 'Delivery' ? (
            <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                  Delivery Destination Address *
                </label>
                <textarea 
                  value={deliveryAddress} 
                  onChange={e => setDeliveryAddress(e.target.value)} 
                  placeholder="Enter full factory/warehouse delivery address" 
                  rows="2"
                  required
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', color: '#475569', marginBottom: '3px' }}>District *</label>
                  <input 
                    value={district} 
                    onChange={e => setDistrict(e.target.value)} 
                    required 
                    placeholder="e.g. Amravati"
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }} 
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', color: '#475569', marginBottom: '3px' }}>State</label>
                  <input 
                    value={state} 
                    onChange={e => setState(e.target.value)} 
                    required
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }} 
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', color: '#475569', marginBottom: '3px' }}>PIN Code *</label>
                  <input 
                    value={pincode} 
                    onChange={e => setPincode(e.target.value)} 
                    required 
                    placeholder="e.g. 444001"
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }} 
                  />
                </div>
              </div>
            </div>
          ) : (
            <div style={{ background: '#f0fdf4', padding: '12px 14px', borderRadius: '10px', border: '1px solid #bbf7d0', fontSize: '0.84rem', color: '#166534' }}>
              <strong>📍 Pickup Location:</strong> {listing.warehouseLocation?.address || listing.societyId?.businessAddress || 'APMC Reception Center Warehouse, Maharashtra'}
            </div>
          )}

          {/* Receiver Contact & Schedule Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                Receiver / Contact Person *
              </label>
              <input 
                value={receiverName} 
                onChange={e => setReceiverName(e.target.value)} 
                required 
                placeholder="Name of contact"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                Contact Mobile Number *
              </label>
              <input 
                type="tel" 
                value={receiverMobile} 
                onChange={e => setReceiverMobile(e.target.value)} 
                required 
                placeholder="10-digit mobile"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {/* Payment Method Selection */}
          <div>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              Payment Pipeline Mode *
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div
                onClick={() => setPaymentMethod('Online')}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: `2px solid ${paymentMethod === 'Online' ? '#16a34a' : '#e2e8f0'}`,
                  background: paymentMethod === 'Online' ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <span style={{ fontSize: '1.2rem' }}>💳</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem', color: paymentMethod === 'Online' ? '#15803d' : '#334155' }}>
                    Online Escrow
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>UPI / NetBanking / NEFT</div>
                </div>
              </div>

              <div
                onClick={() => setPaymentMethod('Offline')}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: `2px solid ${paymentMethod === 'Offline' ? '#16a34a' : '#e2e8f0'}`,
                  background: paymentMethod === 'Offline' ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <span style={{ fontSize: '1.2rem' }}>💵</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem', color: paymentMethod === 'Offline' ? '#15803d' : '#334155' }}>
                    Direct Society Deposit
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Bank Draft / RTGS</div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div style={{ display: 'flex', gap: '12px', marginTop: '10px', paddingTop: '14px', borderTop: '1px solid #f1f5f9' }}>
            <button 
              type="button" 
              onClick={onClose} 
              disabled={loading}
              style={{
                flex: 1,
                padding: '11px',
                borderRadius: '10px',
                border: '1.5px solid #cbd5e1',
                background: '#ffffff',
                color: '#475569',
                fontWeight: 600,
                fontSize: '0.9rem',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={loading || numQty <= 0}
              style={{
                flex: 2,
                padding: '11px',
                borderRadius: '10px',
                border: 'none',
                background: '#16a34a',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.92rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              {loading ? '⏳ Processing Order...' : `✅ Confirm Order (₹${totalPrice.toLocaleString('en-IN')})`}
            </button>
          </div>

        </form>
      </div>
    </div>
  );

  return createPortal(modalElement, document.body);
}
