import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { cropCategories } from '../../data/mockData';
import MakeOfferModal from '../../components/buyer/MakeOfferModal';
import CropDetailMap from '../../components/buyer/CropDetailMap';
import ReviewList from '../../components/shared/ReviewList';
import './CropDetail.css';

export default function CropDetail() {
  const { id } = useParams();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showLightbox, setShowLightbox] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchListing = async () => {
      try {
        const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/${id}`);
        setListing(data);
      } catch (error) {
        console.error("Failed to fetch listing:", error);
      } finally {
        setLoading(false);
      }
    };

    const checkSavedStatus = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        if (!token) return;
        const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/saved-listings`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (data.some(l => l._id === id || l === id)) {
          setIsSaved(true);
        }
      } catch (error) {
        console.error("Failed to check saved status:", error);
      }
    };

    fetchListing();
    checkSavedStatus();
  }, [id]);

  const handleToggleSave = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/saved-listings/${id}/toggle`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsSaved(!isSaved);
    } catch (error) {
      console.error('Failed to toggle save', error);
      alert('Failed to save listing');
    }
  };

  const handleStartChat = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/chat`, {
        otherUserId: listing.userId,
        listingId: listing._id
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      navigate(`/buyer/messages?chatId=${data._id}`);
    } catch (error) {
      console.error('Failed to start chat', error);
      alert('Failed to start chat');
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto' }}></div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="empty-state card" style={{ marginTop: 'var(--space-10)' }}>
        <div className="empty-icon">🤷</div>
        <h3>Listing not found</h3>
        <p>This crop listing may have been removed or sold.</p>
        <Link to="/buyer/marketplace" className="btn btn-primary">Back to Marketplace</Link>
      </div>
    );
  }

  const categoryIcon = cropCategories.find(c => listing.cropCategory.toLowerCase().includes(c.name.toLowerCase().split(' ')[0]))?.icon || '🌱';

  const locationText = [
    listing.pickupLocation?.village,
    listing.pickupLocation?.taluka,
    listing.pickupLocation?.district,
    listing.pickupLocation?.state
  ].filter(Boolean).join(', ');

  const farmerName = listing.farmerId?.fullName || 'Farmer';
  const farmerRating = listing.farmerId?.rating?.average || 4.5;
  const farmerReviews = listing.farmerId?.rating?.count || 12;
  const isVerified = listing.farmerId?.isVerified;

  const coordinates = listing.pickupLocation?.coordinates?.coordinates; // [lng, lat]

  return (
    <div className="crop-detail-page animate-fade-in">
      <Link to="/buyer/marketplace" className="back-link">← Back to Marketplace</Link>

      <div className="crop-detail-grid">
        {/* Left: Image & Details */}
        <div className="crop-detail-left">
          <div className="crop-detail-image" style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <span className="crop-detail-img-placeholder">{categoryIcon}</span>
              {listing.isOrganic && <span className="organic-badge" style={{ fontSize: '0.85rem', padding: '5px 12px' }}>🌿 Organic Certified</span>}
            </div>

            {listing.images && listing.images.length > 0 && (
              <button
                className="btn btn-outline"
                style={{ width: '100%' }}
                onClick={() => { setShowLightbox(true); setActiveImageIndex(0); }}
              >
                🖼️ View Images ({listing.images.length})
              </button>
            )}
          </div>

          <div className="crop-info-card card">
            <h2 className="crop-detail-title">{listing.cropName} {listing.cropVariety && `— ${listing.cropVariety}`}</h2>
            <div className="crop-detail-badges">
              <span className="badge badge-green">{listing.cropCategory}</span>
              {listing.qualityGrade && <span className="badge badge-gray">Grade: {listing.qualityGrade}</span>}
              {listing.isOrganic && <span className="badge badge-green">🌿 Organic</span>}
            </div>

            <p className="crop-detail-desc">{listing.description}</p>

            <div className="crop-detail-specs">
              <div className="spec-item"><span className="spec-label">Quantity</span><span className="spec-value">{listing.quantity} {listing.unit}</span></div>
              <div className="spec-item"><span className="spec-label">Harvest Date</span><span className="spec-value">{listing.harvestDate ? new Date(listing.harvestDate).toLocaleDateString('en-IN') : '—'}</span></div>
              <div className="spec-item"><span className="spec-label">Moisture</span><span className="spec-value">{listing.moisturePercentage ? `${listing.moisturePercentage}%` : '—'}</span></div>
              <div className="spec-item"><span className="spec-label">Views</span><span className="spec-value">{listing.viewCount}</span></div>
              <div className="spec-item"><span className="spec-label">Offers</span><span className="spec-value">{listing.offerCount}</span></div>
              <div className="spec-item"><span className="spec-label">Listed</span><span className="spec-value">{new Date(listing.createdAt).toLocaleDateString('en-IN')}</span></div>
            </div>
          </div>
        </div>

        {/* Right: Price, Farmer, Actions */}
        <div className="crop-detail-right">
          {/* Price Card */}
          <div className="price-card card">
            <div className="price-card-main">
              <span className="price-label">Expected Price</span>
              <div className="price-big">
                ₹{listing.expectedPrice?.toLocaleString('en-IN')}<span>/{listing.unit}</span>
              </div>
            </div>
            <div className="price-card-sub">
              <span>Min Acceptable: <strong>₹{listing.minimumPrice?.toLocaleString('en-IN')}/{listing.unit}</strong></span>
            </div>

            <div className="action-buttons">
              <button
                className="btn btn-accent btn-lg"
                style={{ width: '100%' }}
                onClick={() => setShowOfferModal(true)}
              >
                💰 Make an Offer
              </button>
              <button
                className="btn btn-primary btn-lg"
                style={{ width: '100%' }}
                onClick={handleStartChat}
              >
                💬 Chat with Farmer
              </button>
              <div className="secondary-actions">
                <button
                  className={`btn btn-sm ${isSaved ? 'btn-primary' : 'btn-outline'}`}
                  onClick={handleToggleSave}
                >
                  {isSaved ? '♥ Saved' : '♡ Save'}
                </button>
                <a href={`tel:+91${listing.contactNumber}`} className="btn btn-outline btn-sm">📞 Call</a>
                {listing.whatsappNumber && (
                  <a href={`https://wa.me/91${listing.whatsappNumber}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm" style={{ color: '#25d366', borderColor: '#25d366' }}>💬 WhatsApp</a>
                )}
              </div>
            </div>

            {showOfferModal && (
              <MakeOfferModal
                listing={listing}
                onClose={() => setShowOfferModal(false)}
                onSuccess={() => {
                  setShowOfferModal(false);
                  alert('Offer submitted successfully!');
                }}
              />
            )}
          </div>

          {/* Farmer Card */}
          <div className="farmer-card card">
            <h3>👨‍🌾 Farmer Details</h3>
            <div className="farmer-card-info">
              <div className="avatar-placeholder avatar-lg" style={{ background: '#e8f5e9', color: '#2e7d32', fontSize: '1.5rem' }}>
                {farmerName[0]}
              </div>
              <div>
                <div className="farmer-card-name">
                  {farmerName}
                  {isVerified && <span className="verified-tick" style={{ marginLeft: '6px' }}>✓</span>}
                </div>
                <div className="farmer-card-rating">
                  ⭐ {farmerRating} ({farmerReviews} reviews)
                </div>
                <div className="farmer-card-location">
                  📍 {listing.pickupLocation?.village || listing.pickupLocation?.taluka}, {listing.pickupLocation?.district}
                </div>
              </div>
            </div>

            <div style={{ marginTop: 'var(--space-6)', borderTop: '1px solid var(--border-color)', paddingTop: 'var(--space-4)' }}>
              <h4 style={{ marginBottom: 'var(--space-3)' }}>Recent Reviews</h4>
              <ReviewList userId={listing.farmerId?.userId} />
            </div>
          </div>

          {/* Location Card */}
          <div className="location-card card">
            <h3>📍 Pickup Location & Route</h3>
            <p className="location-address">{listing.pickupLocation?.fullAddress}</p>
            <p className="location-full">{locationText}</p>

            <div style={{ marginTop: 'var(--space-3)' }}>
              {coordinates && coordinates.length === 2 ? (
                <CropDetailMap pickupCoordinates={coordinates} />
              ) : (
                <div className="map-placeholder" style={{ padding: 'var(--space-6)' }}>
                  <div className="map-placeholder-content">
                    <span>🗺️</span>
                    <p>No map coordinates available</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showOfferModal && (
        <MakeOfferModal
          listing={listing}
          onClose={() => setShowOfferModal(false)}
          onSuccess={() => {
            setShowOfferModal(false);
            setShowSuccessModal(true);
          }}
        />
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="modal-overlay" onClick={() => setShowSuccessModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px', textAlign: 'center', padding: '40px 24px', backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎉</div>
            <h2 style={{ marginBottom: '12px', color: '#166534' }}>Offer Placed!</h2>
            <p style={{ color: '#4b5563', marginBottom: '24px', lineHeight: '1.5' }}>
              Your offer has been successfully sent to the farmer. You will be notified once they review it.
            </p>
            <button className="btn btn-primary" onClick={() => { setShowSuccessModal(false); navigate('/buyer/my-offers'); }} style={{ width: '100%', padding: '12px' }}>
              View My Offers
            </button>
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      {showLightbox && listing.images && listing.images.length > 0 && (
        <div className="modal-overlay" onClick={() => setShowLightbox(false)}>
          <div className="modal-content lightbox-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowLightbox(false)}>×</button>
            <div className="lightbox-image-container">
              <img src={listing.images[activeImageIndex]} alt="Crop" className="lightbox-image" />
            </div>
            {listing.images.length > 1 && (
              <div className="lightbox-thumbnails">
                {listing.images.map((img, idx) => (
                  <div
                    key={idx}
                    className={`lightbox-thumbnail ${idx === activeImageIndex ? 'active' : ''}`}
                    onClick={() => setActiveImageIndex(idx)}
                  >
                    <img src={img} alt={`Thumbnail ${idx + 1}`} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
