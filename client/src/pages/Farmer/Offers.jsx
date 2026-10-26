import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import './Offers.css';

export default function Offers() {
  const { user } = useAuth();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, offerId: null, status: null, type: null });
  const [successModal, setSuccessModal] = useState({ isOpen: false, status: null });
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchOffers();
  }, []);

  const fetchOffers = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const [listingsRes, buyerOffersRes] = await Promise.allSettled([
        axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/my/listings`, config),
        axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/offers/farmer`, config)
      ]);

      const societyOffers = listingsRes.status === 'fulfilled' ? (listingsRes.value.data || []).filter(listing => 
        ['price_offered', 'farmer_accepted_price', 'farmer_rejected_price'].includes(listing.status)
      ).map(listing => ({
        _id: listing._id,
        type: 'society_offer',
        status: listing.status === 'price_offered' ? 'pending' : (listing.status === 'farmer_accepted_price' ? 'accepted' : 'rejected'),
        offeredPrice: listing.priceBreakdown?.finalSuggestedPrice || listing.expectedPrice,
        askingPrice: listing.askingPrice || listing.expectedPrice,
        quantity: listing.quantity,
        qualityGrade: listing.qualityGrade,
        message: listing.priceBreakdown?.justificationText || 'Cooperative Society has completed grading and formulated this procurement offer.',
        listingId: { 
          cropName: listing.cropName, 
          unit: listing.unit, 
          cropCategory: listing.cropCategory 
        },
        buyerId: { 
          fullName: listing.societyId?.companyName || listing.societyId?.name || 'Cooperative Society',
          companyName: listing.societyId?.district ? `Society (${listing.societyId.district})` : 'Agricultural Cooperative'
        }
      })) : [];

      const directBuyerOffers = buyerOffersRes.status === 'fulfilled' ? (buyerOffersRes.value.data || []).map(bOffer => ({
        _id: bOffer._id,
        type: 'buyer_offer',
        status: bOffer.status,
        offeredPrice: bOffer.offeredPrice,
        quantity: bOffer.quantity,
        message: bOffer.message || 'Direct buyer bid for your marketplace crop listing.',
        listingId: bOffer.listingId || { cropName: 'Crop', unit: 'Quintal' },
        buyerId: { 
          fullName: bOffer.buyerId?.fullName || 'Verified Buyer',
          companyName: bOffer.buyerId?.companyName || ''
        }
      })) : [];

      setOffers([...societyOffers, ...directBuyerOffers]);
    } catch (err) {
      setError('Failed to load offers');
    } finally {
      setLoading(false);
    }
  };

  const respondToOffer = async (offerId, status, offerType) => {
    try {
      setActionLoading(true);
      if (offerType === 'buyer_offer') {
        await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/offers/${offerId}/respond`, { status }, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
      } else {
        const action = status === 'accepted' ? 'accept' : 'reject';
        await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/${offerId}/respond-offer`, { action }, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
      }
      
      setConfirmModal({ isOpen: false, offerId: null, status: null, type: null });
      setSuccessModal({ isOpen: true, status });
      fetchOffers();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to respond to offer');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
      <div className="spinner" style={{ width: 40, height: 40, borderWidth: 4 }}></div>
    </div>
  );
  
  if (error) return <div style={{ padding: '40px', color: '#ef4444', textAlign: 'center' }}>{error}</div>;

  return (
    <div className="offers-page animate-fade-in">
      <div className="offers-header">
        <h1 className="offers-title">🤝 Incoming Offers</h1>
        <p className="offers-subtitle">Review and manage price offers from interested buyers.</p>
      </div>

      {offers.length === 0 ? (
        <div className="empty-offers">
          <div className="empty-icon">📉</div>
          <h3 className="empty-title">No offers yet</h3>
          <p className="empty-desc">When buyers are interested in your listings and make an offer, they will appear right here for your review.</p>
        </div>
      ) : (
        <div className="offers-list">
          {offers.map(offer => (
            <div key={offer._id} className={`offer-card status-${offer.status}`}>
              <div className="offer-content">
                <div className="offer-image-placeholder">
                  {offer.listingId?.cropCategory?.toLowerCase().includes('fruit') ? '🍎' :
                   offer.listingId?.cropCategory?.toLowerCase().includes('veg') ? '🥕' :
                   offer.listingId?.cropCategory?.toLowerCase().includes('grain') ? '🌾' : '🌱'}
                </div>
                
                <div className="offer-details">
                  <h3 className="offer-crop-name">{offer.listingId?.cropName || 'Unknown Crop'}</h3>
                  <div className="offer-buyer">
                    <span>👤</span> 
                    <strong>{offer.buyerId?.fullName}</strong> 
                    {offer.buyerId?.companyName && <span style={{ color: '#9ca3af' }}>| {offer.buyerId.companyName}</span>}
                  </div>
                  
                  <div className="offer-stats-grid">
                    {offer.askingPrice && (
                      <div className="offer-stat">
                        <span className="offer-stat-label">Your Asking Price</span>
                        <span className="offer-stat-value" style={{ color: '#475569' }}>
                          ₹{offer.askingPrice} <span style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 'normal' }}>/{offer.listingId?.unit}</span>
                        </span>
                      </div>
                    )}
                    <div className="offer-stat">
                      <span className="offer-stat-label">{offer.type === 'society_offer' ? 'Society Offered Price' : 'Offered Price'}</span>
                      <span className="offer-stat-value highlight">₹{offer.offeredPrice} <span style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 'normal' }}>/{offer.listingId?.unit}</span></span>
                    </div>
                    <div className="offer-stat">
                      <span className="offer-stat-label">Quantity</span>
                      <span className="offer-stat-value">{offer.quantity} <span style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 'normal' }}>{offer.listingId?.unit}</span></span>
                    </div>
                  </div>

                  {offer.type === 'society_offer' && offer.status === 'pending' && (
                    <div style={{ marginTop: '8px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '8px 12px', fontSize: '0.85rem', color: '#92400e' }}>
                      ⚠️ <strong>Case B Offer:</strong> Society offer of ₹{offer.offeredPrice} is below your asking price of ₹{offer.askingPrice}. You may accept or reject this offer.
                    </div>
                  )}

                  {offer.message && (
                    <div className="offer-message">
                      "{offer.message}"
                    </div>
                  )}
                </div>
              </div>

              <div className="offer-actions-container">
                <div className={`offer-status-badge status-badge-${offer.status}`}>
                  {offer.status === 'pending' && '⏳ PENDING'}
                  {offer.status === 'accepted' && '✅ ACCEPTED'}
                  {offer.status === 'rejected' && '❌ REJECTED'}
                </div>

                <div className="offer-buttons">
                  {offer.status === 'pending' && (
                    <>
                      <button className="btn-accept" onClick={() => setConfirmModal({ isOpen: true, offerId: offer._id, status: 'accepted', type: offer.type })}>
                        Accept Offer
                      </button>
                      <button className="btn-reject" onClick={() => setConfirmModal({ isOpen: true, offerId: offer._id, status: 'rejected', type: offer.type })}>
                        Reject Offer
                      </button>
                    </>
                  )}

                  {offer.status === 'accepted' && (
                    <Link to="/farmer/transactions" className="btn-view-trans">
                      📄 View Transaction
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirm Modal */}
      {confirmModal.isOpen && (
        <div className="modal-overlay" onClick={() => setConfirmModal({ isOpen: false, offerId: null, status: null, type: null })}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px', padding: '32px 24px', backgroundColor: 'white', borderRadius: '16px', textAlign: 'center', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <h2 style={{ marginBottom: '16px', color: '#1f2937' }}>
              {confirmModal.status === 'accepted' ? 'Accept Offer?' : 'Reject Offer?'}
            </h2>
            <p style={{ color: '#4b5563', marginBottom: '24px', lineHeight: '1.5' }}>
              {confirmModal.status === 'accepted' 
                ? 'Are you sure you want to accept this offer? This will mark your crop listing as SOLD.'
                : 'Are you sure you want to reject this offer? It will be removed from your history.'}
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button 
                className="btn btn-outline" 
                onClick={() => setConfirmModal({ isOpen: false, offerId: null, status: null, type: null })}
                disabled={actionLoading}
              >
                Cancel
              </button>
              <button 
                className={confirmModal.status === 'accepted' ? 'btn btn-primary' : 'btn btn-primary'} 
                style={confirmModal.status === 'rejected' ? { backgroundColor: '#ef4444', borderColor: '#ef4444' } : {}}
                onClick={() => respondToOffer(confirmModal.offerId, confirmModal.status, confirmModal.type)}
                disabled={actionLoading}
              >
                {actionLoading ? 'Processing...' : 'Yes, Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {successModal.isOpen && (
        <div className="modal-overlay" onClick={() => setSuccessModal({ isOpen: false, status: null })}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px', padding: '40px 24px', backgroundColor: 'white', borderRadius: '16px', textAlign: 'center', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>
              {successModal.status === 'accepted' ? '🎉' : '🗑️'}
            </div>
            <h2 style={{ marginBottom: '12px', color: successModal.status === 'accepted' ? '#166534' : '#b91c1c' }}>
              {successModal.status === 'accepted' ? 'Offer Accepted!' : 'Offer Rejected'}
            </h2>
            <p style={{ color: '#4b5563', marginBottom: '24px', lineHeight: '1.5' }}>
              {successModal.status === 'accepted'
                ? 'You have successfully accepted the offer. The crop is now marked as sold!'
                : 'The offer has been rejected and removed from your history.'}
            </p>
            <button className="btn btn-primary" onClick={() => setSuccessModal({ isOpen: false, status: null })} style={{ width: '100%', padding: '12px' }}>
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
