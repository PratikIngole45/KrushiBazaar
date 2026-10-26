import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { cropCategories } from '../../data/mockData';
import CropDetailMap from '../../components/buyer/CropDetailMap';
import ReviewList from '../../components/shared/ReviewList';
import RateFarmerModal from '../../components/shared/RateFarmerModal';
import { useAuth } from '../../context/AuthContext';
import '../../pages/Buyer/CropDetail.css';

export default function SocietyCropDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showLightbox, setShowLightbox] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showProcureModal, setShowProcureModal] = useState(false);
  const [procureLoading, setProcureLoading] = useState(false);
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [slotData, setSlotData] = useState([]);
  const [toast, setToast] = useState(null);
  const [showRateModal, setShowRateModal] = useState(false);
  const [reviewsKey, setReviewsKey] = useState(0);

  // Body scroll lock and Escape key listener when modal is open
  useEffect(() => {
    if (showProcureModal) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') setShowProcureModal(false);
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [showProcureModal]);
  const navigate = useNavigate();

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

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

    fetchListing();
  }, [id]);

  useEffect(() => {
    if (!appointmentDate || !user) return;
    const fetchSlots = async () => {
      try {
        const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/procurement/queue`, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        const booked = data.filter(d => d.inspectionDetails?.appointmentDate === appointmentDate);
        setSlotData(booked);
      } catch(err) {
        console.error("Failed to fetch slots", err);
      }
    };
    fetchSlots();
  }, [appointmentDate, user]);

  const handleProcure = async () => {
    if (!appointmentDate || !appointmentTime) {
      showToast('Please select an appointment date and time.', 'error');
      return;
    }
    setProcureLoading(true);
    try {
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/${id}/society-request`, {
        appointmentDate,
        appointmentTime,
        receptionLocation: user?.businessAddress || '',
        contactPhone: user?.mobileNumber || ''
      }, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setShowProcureModal(false);
      showToast('Procurement request sent successfully! The crop is now waiting for farmer delivery.', 'success');
      setTimeout(() => navigate('/society/dashboard/hub'), 2000);
    } catch (err) {
      console.error(err);
      setShowProcureModal(false);
      showToast('Failed to procure crop: ' + (err.response?.data?.message || err.message), 'error');
    } finally {
      setProcureLoading(false);
    }
  };

  const handleStartChat = async () => {
    try {
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/chat`, {
        otherUserId: listing.userId,
        listingId: listing._id
      }, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      navigate(`/society/messages?chatId=${data._id}`, { state: { directChat: true } });
    } catch (error) {
      console.error('Failed to start chat', error);
      showToast('Failed to start chat. Please try again.', 'error');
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
        <p>This crop listing may have been removed.</p>
        <Link to="/society/dashboard/hub" className="btn btn-primary">Back to Procurement Hub</Link>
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

  const farmerName = listing.farmerId?.fullName || listing.userId?.name || 'Farmer';
  const farmerRating = listing.farmerId?.rating?.average || 0;
  const farmerReviews = listing.farmerId?.rating?.count || 0;
  const isVerified = listing.farmerId?.isVerified;

  // Use actual coordinates if available, otherwise fallback to Amravati center [lng, lat]
  const coordinates = listing.pickupLocation?.coordinates?.coordinates || [77.7523, 20.9320];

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
    <div className="crop-detail-page animate-fade-in" style={{ padding: '20px' }}>
      <Link to="/society/dashboard/hub" className="back-link">← Back to Procurement Hub</Link>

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
              <div className="spec-item"><span className="spec-label">Listed</span><span className="spec-value">{new Date(listing.createdAt).toLocaleDateString('en-IN')}</span></div>
            </div>
          </div>
        </div>

        {/* Right: Price, Farmer, Actions */}
        <div className="crop-detail-right">
          {/* Action Card */}
          <div className="price-card card">
            <div className="price-card-main">
              <span className="price-label">Farmer's Expected Price</span>
              <div className="price-big">
                ₹{listing.expectedPrice?.toLocaleString('en-IN')}<span>/{listing.unit}</span>
              </div>
            </div>

            <div className="action-buttons">
              {listing.status === 'listed' ? (
                <button
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%', marginBottom: '15px' }}
                  onClick={() => setShowProcureModal(true)}
                >
                  📥 Procure Crop
                </button>
              ) : (
                <div style={{ padding: '10px', background: '#e8f5e9', color: '#2e7d32', borderRadius: '8px', textAlign: 'center', marginBottom: '15px', fontWeight: 'bold' }}>
                  Crop is already in pipeline ({listing.status})
                </div>
              )}

              <button
                className="btn btn-outline btn-lg"
                style={{ width: '100%' }}
                onClick={handleStartChat}
              >
                💬 Chat with Farmer
              </button>
            </div>
          </div>

          {/* Farmer Card */}
          <div className="farmer-card card" style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3 style={{ margin: 0 }}>🧑‍🌾 Farmer Details</h3>
              <span className="badge badge-green">Origin Source</span>
            </div>
            <div className="farmer-card-info">
              <div className="avatar-placeholder avatar-lg" style={{ background: '#e8f5e9', color: '#2e7d32', fontSize: '1.5rem' }}>
                {farmerName[0]}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                  <div className="farmer-card-name">
                    {farmerName}
                    {isVerified && <span className="verified-tick" style={{ marginLeft: '6px' }}>✓</span>}
                  </div>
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
                    <span style={{ color: '#666', fontSize: '0.85rem' }}>No reviews yet • <a href="#rate" onClick={(e) => { e.preventDefault(); setShowRateModal(true); }} style={{ color: 'var(--primary)', fontWeight: 600 }}>Rate this Farmer</a></span>
                  )}
                </div>
                <div className="farmer-card-location" style={{ fontSize: '0.82rem', color: '#475569', marginTop: '4px' }}>
                  📍 {listing.pickupLocation?.village || listing.pickupLocation?.taluka || 'Barshitakli'}, {listing.pickupLocation?.district || 'Akola'}, {listing.pickupLocation?.state || 'Maharashtra'}
                </div>

                {/* Privacy-Protected Contact Strip */}
                <div style={{ marginTop: '10px', background: '#f8fafc', padding: '8px 10px', borderRadius: '8px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                    <span>🔒 Phone: </span>
                    <strong style={{ color: '#334155' }}>
                      {listing.contactNumber ? `+91 ${listing.contactNumber.slice(0, 3)}••••${listing.contactNumber.slice(-3)}` : '+91 878••••0380'}
                    </strong>
                    <span style={{ fontSize: '0.7rem', color: '#16a34a', marginLeft: '6px' }}>(Privacy Protected)</span>
                  </div>
                  <button 
                    type="button"
                    onClick={handleStartChat} 
                    className="btn btn-outline btn-sm" 
                    style={{ fontSize: '0.75rem', padding: '3px 10px', borderRadius: '6px', color: 'var(--primary)', borderColor: 'var(--primary)' }}
                  >
                    💬 Chat with Farmer
                  </button>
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

      {/* Receive Crop Confirmation Modal */}
      {showProcureModal && createPortal(
        <div 
          className="universal-modal-overlay" 
          onClick={() => setShowProcureModal(false)}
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
              maxWidth: '520px', 
              width: '100%', 
              maxHeight: '90vh', 
              overflowY: 'auto', 
              padding: '28px 24px', 
              borderRadius: '20px', 
              textAlign: 'center', 
              background: '#ffffff',
              boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(226, 232, 240, 0.8)',
              position: 'relative',
              boxSizing: 'border-box'
            }}
          >
            {/* Top Close Button */}
            <button 
              type="button" 
              onClick={() => setShowProcureModal(false)}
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

            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🚜</div>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '1.25rem', color: 'var(--text-primary)', fontWeight: 700 }}>Request Crop for Processing</h3>
            <p style={{ margin: '0 0 16px 0', color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: '1.55' }}>
              You are requesting <strong>{listing.cropName}</strong> from <strong>{listing.farmerId?.fullName}</strong> to be delivered to the society for inspection, grading &amp; pricing.
            </p>
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', padding: '12px 14px', marginBottom: '16px', textAlign: 'left', fontSize: '0.84rem', color: '#92400e', lineHeight: '1.5' }}>
              <strong>⚠️ Note:</strong> The farmer's expected price is <strong>₹{listing.expectedPrice?.toLocaleString('en-IN')}/{listing.unit}</strong>. The final price will be determined after quality inspection and grading at the society — it may increase or decrease based on quality.
            </div>

            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 14px', marginBottom: '18px', textAlign: 'left', fontSize: '0.84rem' }}>
              <div style={{ fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <span>🏛️</span> Receiving Society Center:
              </div>
              <div style={{ color: '#0f172a', fontWeight: 700, fontSize: '0.95rem' }}>
                {user?.companyName || user?.name || 'Cooperative Society'}
              </div>
              <div style={{ color: '#475569', fontSize: '0.82rem', marginTop: '2px' }}>
                📍 {[user?.businessAddress, user?.taluka, user?.district, user?.state].filter(Boolean).join(', ') || 'APMC Reception Center'}
              </div>
              <div style={{ color: '#475569', fontSize: '0.82rem', marginTop: '4px' }}>
                📞 Helpline / QC Desk: <strong>+91 {user?.mobileNumber || '8788880380'}</strong>
              </div>
            </div>
            
            <div style={{ textAlign: 'left', marginBottom: '20px' }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: 700 }}>Select Delivery Date & Slot</h4>
              <p style={{ margin: '0 0 14px 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>Pick a date to see available warehouse slots. Max 5 farmers per slot.</p>
              
              <div style={{ marginBottom: '14px' }}>
                <input 
                  type="date" 
                  value={appointmentDate}
                  onChange={(e) => { setAppointmentDate(e.target.value); setAppointmentTime(''); }}
                  min={new Date().toISOString().split('T')[0]}
                  className="form-control"
                  style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontWeight: '500', fontSize: '1rem', color: 'var(--primary-color)' }}
                  required
                />
              </div>

              {appointmentDate && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  {[
                    { id: '09:00 AM - 11:00 AM', label: 'Morning', time: '09:00 - 11:00 AM' },
                    { id: '11:00 AM - 01:00 PM', label: 'Midday', time: '11:00 - 01:00 PM' },
                    { id: '02:00 PM - 04:00 PM', label: 'Afternoon', time: '02:00 - 04:00 PM' },
                    { id: '04:00 PM - 06:00 PM', label: 'Evening', time: '04:00 - 06:00 PM' }
                  ].map(slot => {
                    const bookedCount = slotData.filter(d => d.inspectionDetails?.appointmentTime === slot.id).length;
                    const maxCapacity = 5;
                    const isFull = bookedCount >= maxCapacity;
                    const isSelected = appointmentTime === slot.id;
                    
                    let bg = '#f8fafc', border = '#e2e8f0', color = '#334155';
                    if (isFull) { bg = '#fef2f2'; border = '#fecaca'; color = '#ef4444'; }
                    else if (isSelected) { bg = 'var(--primary-color)'; border = 'var(--primary-color)'; color = '#fff'; }
                    
                    return (
                      <div 
                        key={slot.id}
                        onClick={() => !isFull && setAppointmentTime(slot.id)}
                        style={{
                          background: bg,
                          border: `2px solid ${border}`,
                          borderRadius: '12px',
                          padding: '10px',
                          cursor: isFull ? 'not-allowed' : 'pointer',
                          transition: 'all 0.2s',
                          opacity: isFull ? 0.6 : 1,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          position: 'relative'
                        }}
                      >
                        {isSelected && <span style={{ position: 'absolute', top: '-8px', right: '-8px', background: '#fff', borderRadius: '50%', padding: '2px', color: 'var(--primary-color)' }}>✅</span>}
                        <strong style={{ fontSize: '0.88rem', color: color }}>{slot.label}</strong>
                        <span style={{ fontSize: '0.74rem', color: isSelected ? '#e0f2fe' : '#64748b', marginBottom: '6px' }}>{slot.time}</span>
                        
                        {/* Visual Capacity Bar */}
                        <div style={{ width: '100%', height: '5px', background: isSelected ? 'rgba(255,255,255,0.3)' : '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ 
                            height: '100%', 
                            width: `${(bookedCount / maxCapacity) * 100}%`, 
                            background: isFull ? '#ef4444' : isSelected ? '#fff' : (bookedCount > 2 ? '#f59e0b' : '#10b981')
                          }}></div>
                        </div>
                        <span style={{ fontSize: '0.68rem', color: isSelected ? '#e0f2fe' : '#94a3b8', marginTop: '4px' }}>
                          {isFull ? 'Fully Booked' : `${maxCapacity - bookedCount} slots left`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
              {!appointmentDate && (
                <div style={{ textAlign: 'center', padding: '16px', background: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1', color: '#94a3b8', fontSize: '0.85rem' }}>
                  Please select a date above to view available time slots.
                </div>
              )}
            </div>
            
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowProcureModal(false)}
                disabled={procureLoading}
                style={{ minWidth: '120px', borderRadius: '10px' }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleProcure}
                disabled={procureLoading}
                style={{ minWidth: '140px', borderRadius: '10px' }}
              >
                {procureLoading ? '⏳ Processing...' : '✅ Send Request'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)',
          padding: '14px 28px', borderRadius: '12px', zIndex: 10000,
          background: toast.type === 'success' ? '#15803d' : '#dc2626',
          color: '#fff', fontWeight: 600, fontSize: '0.95rem',
          boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
          display: 'flex', alignItems: 'center', gap: '10px',
          animation: 'fadeInUp 0.3s ease'
        }}>
          <span>{toast.type === 'success' ? '✅' : '❌'}</span>
          {toast.message}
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
