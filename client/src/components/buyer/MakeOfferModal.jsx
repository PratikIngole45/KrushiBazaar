import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './MakeOfferModal.css';

export default function MakeOfferModal({ listing, onClose, onSuccess }) {
  const { user } = useAuth();
  const [offerPrice, setOfferPrice] = useState(listing.expectedPrice || '');
  const [quantity, setQuantity] = useState(listing.quantity || '');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [duplicateError, setDuplicateError] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!offerPrice || !quantity) {
      setError('Please fill in all required fields');
      return;
    }

    if (offerPrice < listing.minimumPrice) {
      setError(`Offer price cannot be less than the minimum price of ₹${listing.minimumPrice}/${listing.unit}`);
      return;
    }

    try {
      setLoading(true);
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/offers`, {
        listingId: listing._id || listing.id, // Support mock or real ID
        offeredPrice: Number(offerPrice),
        quantity: Number(quantity),
        message
      }, {
        headers: {
          Authorization: `Bearer ${user.token}` // Ensure user token is sent
        }
      });
      onSuccess();
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Failed to submit offer';
      if (errMsg.toLowerCase().includes('already have a pending offer')) {
        setDuplicateError(true);
      } else {
        setError(errMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay make-offer-modal" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        {duplicateError ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
            <h2 style={{ marginBottom: '12px', color: '#b91c1c' }}>Offer Already Submitted</h2>
            <p style={{ color: '#4b5563', marginBottom: '24px', lineHeight: '1.5' }}>
              You already have a pending offer for this listing. Please wait for the farmer to respond before making another offer.
            </p>
            <button className="btn btn-primary" onClick={onClose} style={{ width: '100%', padding: '12px' }}>
              Got it
            </button>
          </div>
        ) : (
          <>
            <div className="modal-header">
              <h2>Make an Offer</h2>
              <button className="btn-close" onClick={onClose}>×</button>
            </div>
            
            <form onSubmit={handleSubmit} className="modal-body">

              <div className="offer-summary" style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                <p style={{ margin: '0 0 8px', fontWeight: 'bold' }}>{listing.cropName}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <span>Expected: ₹{listing.expectedPrice}/{listing.unit}</span>
                  <span>Min Acceptable: ₹{listing.minimumPrice}/{listing.unit}</span>
                </div>
              </div>

              {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{error}</div>}

              <div className="form-group">
                <label>Your Offer Price (₹ per {listing.unit}) *</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={offerPrice}
                  onChange={e => setOfferPrice(e.target.value)}
                  min={listing.minimumPrice}
                  required 
                />
              </div>

              <div className="form-group">
                <label>Quantity ({listing.unit}) *</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={quantity}
                  onChange={e => setQuantity(e.target.value)}
                  max={listing.quantity}
                  required 
                />
              </div>

              <div className="form-group">
                <label>Message to Farmer (Optional)</label>
                <textarea 
                  className="form-textarea" 
                  rows="3" 
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="E.g., I can pick this up tomorrow."
                ></textarea>
              </div>

              <div className="modal-footer" style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button type="button" className="btn btn-outline" onClick={onClose} disabled={loading}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Submitting...' : 'Submit Offer'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
