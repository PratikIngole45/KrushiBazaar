import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './MakeOfferModal.css'; // Reuse CSS

export default function PlaceOrderModal({ listing, onClose, onSuccess }) {
  const { user } = useAuth();
  const [quantity, setQuantity] = useState(listing.quantity || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // New fields
  const [deliveryType, setDeliveryType] = useState('Delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [district, setDistrict] = useState('');
  const [taluka, setTaluka] = useState('');
  const [pincode, setPincode] = useState('');
  const [preferredDeliveryDate, setPreferredDeliveryDate] = useState('');
  const [receiverName, setReceiverName] = useState(user?.name || '');
  const [receiverMobile, setReceiverMobile] = useState(user?.mobileNumber || '');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');

  const expectedPrice = listing.expectedPrice || 0;
  const totalPrice = Number(quantity) * expectedPrice;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!quantity || quantity <= 0) {
      setError('Please enter a valid quantity.');
      return;
    }
    if (quantity > listing.quantity) {
      setError(`Cannot order more than available (${listing.quantity} ${listing.unit})`);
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
        quantity: Number(quantity),
        unit: listing.unit,
        totalPrice: totalPrice,
        deliveryType,
        deliveryAddress,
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

  return (
    <div className="modal-overlay make-offer-modal" onClick={onClose} style={{ zIndex: 1000, overflowY: 'auto', padding: '20px 0' }}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px', margin: 'auto' }}>
        <div className="modal-header">
          <h2>Place Order to Society</h2>
          <button type="button" className="btn-close" onClick={onClose}>&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="offer-form" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {error && <div className="error-message">{error}</div>}

          <div className="offer-summary" style={{ background: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <h3 style={{ margin: '0 0 5px 0', fontSize: '1.2rem', color: '#1e293b' }}>{listing.cropName}</h3>
            {listing.cropVariety && <div style={{ fontSize: '0.9rem', color: '#64748b' }}>Variety: {listing.cropVariety}</div>}
            {listing.qualityGrade && <div style={{ fontSize: '0.9rem', color: '#64748b' }}>Quality: Grade {listing.qualityGrade}</div>}
            {listing.packagingDetails?.batchNumber && <div style={{ fontSize: '0.9rem', color: '#64748b' }}>Lot ID: {listing.packagingDetails.batchNumber}</div>}
            
            <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed #cbd5e1', paddingTop: '10px' }}>
              <span><strong>Available:</strong> {listing.quantity} {listing.unit}</span>
              <span><strong>Society Price:</strong> ₹{expectedPrice.toLocaleString('en-IN')}/{listing.unit}</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <div className="form-group">
              <label>Order Quantity *</label>
              <input
                type="number"
                className="form-input"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                min="1"
                max={listing.quantity}
              />
            </div>
            <div className="form-group">
              <label>Total Price (₹)</label>
              <input
                type="number"
                value={totalPrice}
                readOnly
                className="form-input readonly-input"
                style={{ background: '#f1f5f9', color: '#166534', fontWeight: 'bold' }}
              />
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '10px 0' }} />

          <div className="form-group">
            <label>Delivery Type *</label>
            <select className="form-input" value={deliveryType} onChange={e => setDeliveryType(e.target.value)} required>
              <option value="Delivery">Delivery (Society arranges transport)</option>
              <option value="Self Pickup">Self Pickup (Buyer handles transport)</option>
            </select>
          </div>

          {deliveryType === 'Delivery' && (
            <>
              <div className="form-group">
                <label>Delivery Address *</label>
                <textarea 
                  className="form-input" 
                  value={deliveryAddress} 
                  onChange={e => setDeliveryAddress(e.target.value)} 
                  placeholder="Enter delivery address" 
                  rows="2"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="form-group">
                  <label>State *</label>
                  <input className="form-input" value={state} onChange={e => setState(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>District *</label>
                  <input className="form-input" value={district} onChange={e => setDistrict(e.target.value)} required placeholder="e.g. Amravati" />
                </div>
                <div className="form-group">
                  <label>Taluka</label>
                  <input className="form-input" value={taluka} onChange={e => setTaluka(e.target.value)} placeholder="Select or Enter" />
                </div>
                <div className="form-group">
                  <label>PIN Code *</label>
                  <input className="form-input" value={pincode} onChange={e => setPincode(e.target.value)} required placeholder="e.g. 444001" />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label>Preferred Delivery/Pickup Date</label>
            <input type="date" className="form-input" value={preferredDeliveryDate} onChange={e => setPreferredDeliveryDate(e.target.value)} />
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '10px 0' }} />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <div className="form-group">
              <label>Receiver Name *</label>
              <input className="form-input" value={receiverName} onChange={e => setReceiverName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Receiver Mobile *</label>
              <input type="tel" className="form-input" value={receiverMobile} onChange={e => setReceiverMobile(e.target.value)} required />
            </div>
          </div>

          <div className="form-group">
            <label>Special Instructions</label>
            <textarea className="form-input" value={specialInstructions} onChange={e => setSpecialInstructions(e.target.value)} placeholder="Optional (e.g. Needs 50kg bags)" rows="2" />
          </div>

          <div className="form-group">
            <label>Payment Method *</label>
            <select className="form-input" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} required>
              <option value="" disabled>Select Payment Method ▼</option>
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
            </select>
          </div>

          <div className="form-actions" style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={loading} style={{ flex: 1, padding: '12px' }}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ flex: 1, padding: '12px' }}>
              {loading ? 'Processing...' : 'Confirm Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
