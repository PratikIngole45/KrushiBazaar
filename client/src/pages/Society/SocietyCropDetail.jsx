import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { cropCategories } from '../../data/mockData';
import CropDetailMap from '../../components/buyer/CropDetailMap';
import ReviewList from '../../components/shared/ReviewList';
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
        appointmentTime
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

  const farmerName = listing.farmerId?.fullName || 'Farmer';
  const farmerRating = listing.farmerId?.rating?.average || 4.5;
  const farmerReviews = listing.farmerId?.rating?.count || 12;
  const isVerified = listing.farmerId?.isVerified;

  // Use actual coordinates if available, otherwise fallback to Amravati center [lng, lat]
  const coordinates = listing.pickupLocation?.coordinates?.coordinates || [77.7523, 20.9320];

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
                <div style={{ marginTop: '10px', display: 'flex', gap: '10px' }}>
                  <a href={`tel:+91${listing.contactNumber}`} className="btn btn-outline btn-sm">📞 {listing.contactNumber}</a>
                  {listing.whatsappNumber && (
                    <a href={`https://wa.me/91${listing.whatsappNumber}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm" style={{ color: '#25d366', borderColor: '#25d366' }}>💬 WhatsApp</a>
                  )}
                </div>
              </div>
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
      {showProcureModal && (
        <div className="modal-overlay" onClick={() => setShowProcureModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '480px', padding: '32px', borderRadius: '16px', textAlign: 'center', animation: 'fadeInUp 0.3s ease' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🚜</div>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '1.25rem', color: 'var(--text-primary)' }}>Request Crop for Processing</h3>
            <p style={{ margin: '0 0 16px 0', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6' }}>
              You are requesting <strong>{listing.cropName}</strong> from <strong>{listing.farmerId?.fullName}</strong> to be delivered to the society for inspection, grading &amp; pricing.
            </p>
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', padding: '12px 16px', marginBottom: '20px', textAlign: 'left', fontSize: '0.85rem', color: '#92400e', lineHeight: '1.5' }}>
              <strong>⚠️ Note:</strong> The farmer's expected price is <strong>₹{listing.expectedPrice?.toLocaleString('en-IN')}/{listing.unit}</strong>. The final price will be determined after quality inspection and grading at the society — it may increase or decrease based on quality.
            </div>
            
            <div style={{ textAlign: 'left', marginBottom: '20px' }}>
              <h4 style={{ margin: '0 0 10px 0', fontSize: '0.95rem', color: 'var(--text-primary)' }}>Select Delivery Date & Slot</h4>
              <p style={{ margin: '0 0 16px 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Pick a date to see available warehouse slots. Max 5 farmers per slot.</p>
              
              <div style={{ marginBottom: '16px' }}>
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
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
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
                          padding: '12px',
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
                        <strong style={{ fontSize: '0.9rem', color: color }}>{slot.label}</strong>
                        <span style={{ fontSize: '0.75rem', color: isSelected ? '#e0f2fe' : '#64748b', marginBottom: '6px' }}>{slot.time}</span>
                        
                        {/* Visual Capacity Bar */}
                        <div style={{ width: '100%', height: '6px', background: isSelected ? 'rgba(255,255,255,0.3)' : '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ 
                            height: '100%', 
                            width: `${(bookedCount / maxCapacity) * 100}%`, 
                            background: isFull ? '#ef4444' : isSelected ? '#fff' : (bookedCount > 2 ? '#f59e0b' : '#10b981')
                          }}></div>
                        </div>
                        <span style={{ fontSize: '0.7rem', color: isSelected ? '#e0f2fe' : '#94a3b8', marginTop: '4px' }}>
                          {isFull ? 'Fully Booked' : `${maxCapacity - bookedCount} slots left`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
              {!appointmentDate && (
                <div style={{ textAlign: 'center', padding: '20px', background: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1', color: '#94a3b8', fontSize: '0.9rem' }}>
                  Please select a date above to view available time slots.
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                className="btn btn-outline"
                onClick={() => setShowProcureModal(false)}
                disabled={procureLoading}
                style={{ minWidth: '120px', borderRadius: '10px' }}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleProcure}
                disabled={procureLoading}
                style={{ minWidth: '140px', borderRadius: '10px' }}
              >
                {procureLoading ? '⏳ Processing...' : '✅ Send Request'}
              </button>
            </div>
          </div>
        </div>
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
    </div>
  );
}
