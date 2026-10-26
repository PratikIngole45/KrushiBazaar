import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { cropCategories } from '../../data/mockData';
import PlaceOrderModal from '../../components/buyer/PlaceOrderModal';
import CropDetailMap from '../../components/buyer/CropDetailMap';
import ReviewList from '../../components/shared/ReviewList';
import RateFarmerModal from '../../components/shared/RateFarmerModal';
import './CropDetail.css';

export default function CropDetail() {
  const { id } = useParams();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  // Default to false to show the blur effect for non-premium users
  const [isPremium, setIsPremium] = useState(false);
  
  const [showLightbox, setShowLightbox] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [showRateModal, setShowRateModal] = useState(false);
  const [reviewsKey, setReviewsKey] = useState(0);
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

  const handleStartChat = async (targetUserId) => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/chat`, {
        otherUserId: targetUserId,
        listingId: listing._id
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      navigate(`/buyer/messages?chatId=${data._id}`, { state: { directChat: true } });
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

  const displayLocation = listing.societyId ? {
    village: listing.societyId.village,
    taluka: listing.societyId.taluka,
    district: listing.societyId.district,
    state: listing.societyId.state,
    fullAddress: listing.warehouseLocation?.address 
      ? `Warehouse: ${listing.warehouseLocation.address}`
      : `Society Warehouse, ${listing.societyId.village || ''} ${listing.societyId.taluka || ''}`.trim()
  } : listing.pickupLocation;

  const locationText = [
    displayLocation?.village,
    displayLocation?.taluka,
    displayLocation?.district,
    displayLocation?.state
  ].filter(Boolean).join(', ');

  const farmerName = listing.farmerId?.fullName || 'Farmer';
  const farmerRating = listing.farmerId?.rating?.average || 0;
  const farmerReviews = listing.farmerId?.rating?.count || 0;
  const isVerified = listing.farmerId?.isVerified;

  const societyName = listing.societyId?.companyName || listing.societyId?.name || 'Partner Society';
  const societyRegNo = listing.societyId?.registrationDetails?.societyRegNo || 'Pending Verification';
  const societyMobile = listing.societyId?.mobileNumber || 'Not provided';

  const coordinates = listing.pickupLocation?.coordinates?.coordinates || [77.7523, 20.9320]; // [lng, lat] - Default to Amravati

  const handleReviewSubmitted = (newReview) => {
    setReviewsKey(prev => prev + 1);
    if (listing?.farmerId && typeof listing.farmerId === 'object') {
      const currentAvg = listing.farmerId.rating?.average || 0;
      const currentCount = listing.farmerId.rating?.count || 0;
      const newCount = currentCount + 1;
      const newAvg = Number(((currentAvg * currentCount + (newReview?.rating || 5)) / newCount).toFixed(1));
      setListing(prev => ({
        ...prev,
        farmerId: {
          ...prev.farmerId,
          rating: {
            average: newAvg,
            count: newCount
          }
        }
      }));
    }
  };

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

          {/* Farmer Card (Moved to Left Column) */}
          <div className="farmer-card card" style={{ marginTop: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3 style={{ margin: 0 }}>👨‍🌾 Farmer Details</h3>
              <span className="badge badge-gray" style={{ fontSize: '0.75rem' }}>Verified Producer</span>
            </div>
            <div className="farmer-card-info">
              <div className="avatar-placeholder avatar-lg" style={{ background: '#e8f5e9', color: '#2e7d32', fontSize: '1.5rem' }}>
                {farmerName[0]}
              </div>
              <div style={{ flex: 1 }}>
                <div className="farmer-card-name" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <span>
                    {farmerName}
                    <span className="verified-tick" style={{ marginLeft: '6px' }}>✓</span>
                  </span>
                  <button 
                    type="button" 
                    className="btn btn-outline btn-sm" 
                    style={{ fontSize: '0.75rem', padding: '3px 10px', borderRadius: '14px', borderColor: '#f59e0b', color: '#b45309', fontWeight: 600 }}
                    onClick={() => setShowRateModal(true)}
                  >
                    ⭐ Rate Farmer
                  </button>
                </div>
                <div className="farmer-card-rating" style={{ marginTop: '4px' }}>
                  {farmerReviews > 0 ? (
                    <span style={{ color: '#b45309', fontWeight: 600 }}>⭐ {farmerRating} ({farmerReviews} {farmerReviews === 1 ? 'review' : 'reviews'})</span>
                  ) : (
                    <span style={{ color: '#666', fontSize: '0.85rem' }}>No reviews yet • <a href="#rate" onClick={(e) => { e.preventDefault(); setShowRateModal(true); }} style={{ color: 'var(--primary)', fontWeight: 600 }}>Be the first to rate!</a></span>
                  )}
                </div>
                <div className="farmer-card-location" style={{ fontSize: '0.82rem', color: '#475569', marginTop: '4px' }}>
                  📍 {listing.pickupLocation?.village || listing.pickupLocation?.taluka || 'Barshitakli'}, {listing.pickupLocation?.district || 'Akola'}, {listing.pickupLocation?.state || 'Maharashtra'}
                </div>

                <div style={{ marginTop: '10px', background: '#f8fafc', padding: '8px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#475569' }}>
                  <span>🛡️</span>
                  <span>Direct farmer contact is protected. Quality inspection, grading, and procurement are fully managed via the assigned cooperative society.</span>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 'var(--space-6)', borderTop: '1px solid var(--border-color)', paddingTop: 'var(--space-4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
                <h4 style={{ margin: 0 }}>Recent Reviews</h4>
                <button 
                  type="button" 
                  onClick={() => setShowRateModal(true)} 
                  style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
                >
                  + Add Review
                </button>
              </div>
              {listing.farmerId?.userId || listing.userId ? (
                <ReviewList key={reviewsKey} userId={listing.farmerId?.userId || listing.userId} />
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>Review data unavailable.</p>
              )}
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
                onClick={() => setShowOrderModal(true)}
              >
                🛒 Place Order with Society
              </button>
              {listing.societyId && (
                <button
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%', marginBottom: '10px' }}
                  onClick={() => handleStartChat(listing.societyId._id || listing.societyId)}
                >
                  💬 Chat with Society
                </button>
              )}
              <div className="secondary-actions" style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
                <Link to={`/verify/${listing._id}`} className="btn btn-sm btn-outline" style={{ flex: 1, textAlign: 'center' }}>
                  🔗 Traceability Report
                </Link>
                <button
                  className={`btn btn-sm ${isSaved ? 'btn-primary' : 'btn-outline'}`}
                  onClick={handleToggleSave}
                  style={{ flex: 1 }}
                >
                  {isSaved ? '♥ Saved' : '♡ Save'}
                </button>
              </div>
            </div>

            {showOrderModal && (
              <PlaceOrderModal
                listing={listing}
                onClose={() => setShowOrderModal(false)}
                onSuccess={() => {
                  setShowOrderModal(false);
                  setOrderSuccess(true);
                  setTimeout(() => {
                    setOrderSuccess(false);
                    navigate('/buyer/orders');
                  }, 2500);
                }}
              />
            )}

            {/* Beautiful Success Modal */}
            {orderSuccess && (
              <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000 }}>
                <div style={{ background: '#fff', padding: '3rem', borderRadius: '24px', width: '400px', maxWidth: '90%', textAlign: 'center', animation: 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)', boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }}>
                  <div style={{ width: '80px', height: '80px', background: '#e0f2fe', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px auto' }}>
                    <span style={{ fontSize: '3rem' }}>🎉</span>
                  </div>
                  <h2 style={{ color: '#0f172a', marginBottom: '10px', fontSize: '1.75rem' }}>Order Placed!</h2>
                  <p style={{ color: '#64748b', marginBottom: '25px', lineHeight: '1.5' }}>Your request has been securely sent to the Society. You will be redirected to track your order.</p>
                  
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', color: '#3b82f6', fontWeight: '500' }}>
                    <div className="spinner" style={{ width: '16px', height: '16px', border: '2px solid rgba(59, 130, 246, 0.3)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                    Redirecting...
                  </div>
                </div>
              </div>
            )}

            {/* Premium Subscription Modal */}
            {showPremiumModal && (
              <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
                <div style={{ background: '#fff', padding: '2.5rem', borderRadius: '16px', width: '450px', maxWidth: '90%', textAlign: 'center', animation: 'slideUp 0.3s ease-out' }}>
                  <h2 style={{ color: '#FFD700', fontSize: '3rem', margin: '0 0 10px 0' }}>👑</h2>
                  <h2 style={{ color: '#1B5E20', marginBottom: '10px' }}>KrushiBazaar Pro</h2>
                  <p style={{ color: '#555', marginBottom: '20px' }}>Upgrade to Premium to view direct contact numbers and bypass Society fees!</p>
                  
                  <div style={{ background: '#F9FAFB', padding: '1.5rem', borderRadius: '12px', border: '1px solid #E5E7EB', marginBottom: '20px' }}>
                    <h3 style={{ margin: '0 0 10px 0', color: '#111827' }}>₹999 <span style={{ fontSize: '1rem', color: '#6B7280' }}>/ month</span></h3>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, textAlign: 'left', color: '#4B5563', fontSize: '0.95rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <li>✅ Direct Farmer Contact Numbers</li>
                      <li>✅ Priority Society Procurement</li>
                      <li>✅ Zero Logistics Surcharge</li>
                    </ul>
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button 
                      onClick={() => { setIsPremium(true); setShowPremiumModal(false); alert('Successfully Upgraded to Premium! You can now view contact details.'); }} 
                      style={{ flex: 1, padding: '12px', background: '#FFD700', color: '#000', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' }}
                    >
                      Subscribe Now
                    </button>
                    <button 
                      onClick={() => setShowPremiumModal(false)} 
                      style={{ flex: 1, padding: '12px', background: '#E5E7EB', color: '#374151', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                      Maybe Later
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Society Card */}
          {listing.societyId && (
            <div className="farmer-card card" style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <h3 style={{ margin: 0 }}>🏢 Society Details</h3>
                <span className="badge badge-green">Verified Partner</span>
              </div>
              <div className="farmer-card-info">
                <div className="avatar-placeholder avatar-lg" style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '1.5rem' }}>
                  {societyName[0]}
                </div>
                <div>
                  <div className="farmer-card-name">
                    {societyName}
                    <span className="verified-tick" style={{ marginLeft: '6px' }}>✓</span>
                  </div>
                  <div className="farmer-card-location" style={{ marginTop: '4px' }}>
                    Registration No: {societyRegNo}
                  </div>
                  {isPremium ? (
                     <div className="farmer-card-location" style={{ marginTop: '4px', color: '#16a34a', fontWeight: '500' }}>
                       📞 {societyMobile}
                     </div>
                  ) : (
                     <div className="farmer-card-location" style={{ marginTop: '4px', cursor: 'pointer', color: '#3b82f6', textDecoration: 'underline' }} onClick={() => setShowPremiumModal(true)}>
                       📞 Unlock Contact Number
                     </div>
                  )}
                </div>
              </div>
            </div>
          )}


          {/* Location Card */}
          <div className="location-card card">
            <h3>📍 Current Storage Location</h3>
            <p className="location-address">{displayLocation?.fullAddress}</p>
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
      {/* Rate Farmer Modal */}
      <RateFarmerModal
        isOpen={showRateModal}
        listing={listing}
        farmerName={farmerName}
        onClose={() => setShowRateModal(false)}
        onReviewSubmitted={handleReviewSubmitted}
      />
    </div>
  );
}
