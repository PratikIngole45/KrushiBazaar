import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './MakeOfferModal.css'; // Reuse CSS

export default function PlaceOrderModal({ listing, onClose, onSuccess }) {
  const { user } = useAuth();
  const [quantity, setQuantity] = useState(listing.quantity || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

    try {
      setLoading(true);
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/orders`, {
        cropListingId: listing._id,
        quantity: Number(quantity),
        unit: listing.unit,
        totalPrice: totalPrice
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
    <div className="modal-overlay make-offer-modal" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Place Order to Society</h2>
          <button type="button" className="btn-close" onClick={onClose}>&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="offer-form">
          {error && <div className="error-message">{error}</div>}

          <div className="offer-summary">
            <p><strong>{listing.cropName}</strong></p>
            <div className="summary-details">
              <span><strong>Available:</strong> {listing.quantity} {listing.unit}</span>
              <span><strong>Society Price:</strong> ₹{expectedPrice.toLocaleString('en-IN')}/{listing.unit}</span>
            </div>
          </div>

          <div className="form-group">
            <label>Order Quantity ({listing.unit})</label>
            <input
              type="number"
              className="form-input"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder={`Enter quantity in ${listing.unit}`}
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
              style={{ background: '#f5f5f5', cursor: 'not-allowed', color: '#1B5E20', fontWeight: 'bold' }}
            />
          </div>

          <div className="form-actions" style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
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
