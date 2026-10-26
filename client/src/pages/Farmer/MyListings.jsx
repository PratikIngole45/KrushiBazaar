import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { cropCategories } from '../../data/mockData';
import { useAuth } from '../../context/AuthContext';
import EditCropModal from '../../components/farmer/EditCropModal';
import AppointmentPassModal from '../../components/farmer/AppointmentPassModal';
import './MyListings.css';

export default function MyListings() {
  const { user, socket } = useAuth();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'listed');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);
  const [farmerListings, setFarmerListings] = useState([]);
  const [loading, setLoading] = useState(false);

  // Custom Modal States
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [actionModal, setActionModal] = useState({ show: false, type: '', message: '' });
  const [viewBreakdownModal, setViewBreakdownModal] = useState(null);
  const [editingCrop, setEditingCrop] = useState(null);
  const [selectedAppointmentPass, setSelectedAppointmentPass] = useState(null);

  useEffect(() => {
    const fetchMyListings = async () => {
      setLoading(true);
      try {
        const token = user?.token;
        const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/my/listings`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setFarmerListings(data);
      } catch (err) {
        console.error(err);
        setFarmerListings([]);
        setActionModal({ show: true, type: 'error', message: 'Failed to fetch listings: ' + (err.response?.data?.message || err.message) });
      } finally {
        setLoading(false);
      }
    };
    fetchMyListings();
  }, [user]);

  useEffect(() => {
    if (!socket) return;

    const handleListingUpdated = (updatedListing) => {
      setFarmerListings(prevListings => {
        const exists = prevListings.find(l => l._id === updatedListing._id);
        if (exists) {
          return prevListings.map(l => l._id === updatedListing._id ? updatedListing : l);
        } else {
          return [updatedListing, ...prevListings];
        }
      });
    };

    socket.on('listing_updated', handleListingUpdated);
    return () => socket.off('listing_updated', handleListingUpdated);
  }, [socket]);

  const handleDeleteClick = (id) => {
    setItemToDelete(id);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setDeleteLoading(true);
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/${itemToDelete}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFarmerListings(prev => prev.filter(l => l._id !== itemToDelete));
      setItemToDelete(null);
      setActionModal({ show: true, type: 'success', message: 'Crop listing has been deleted successfully!' });
    } catch (err) {
      console.error(err);
      setItemToDelete(null);
      setActionModal({ show: true, type: 'error', message: 'Failed to delete crop: ' + (err.response?.data?.message || err.message) });
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleEdit = (crop) => {
    setEditingCrop(crop);
  };

  const isListingCompleted = (l) => {
    return ['sold', 'expired', 'archived', 'paused', 'rejected', 'farmer_rejected_price'].includes(l.status) || !!l.hasBuyerOrder || !!l.isSold;
  };

  const isListingProcessing = (l) => {
    if (isListingCompleted(l)) return false;
    return ['farmer_delivered', 'inspected', 'graded', 'farmer_accepted_price', 'packaged', 'in_warehouse', 'published'].includes(l.status);
  };

  const listedCount = farmerListings.filter(l => l.status === 'listed').length;
  const appointmentsCount = farmerListings.filter(l => l.status === 'society_requested').length;
  const offersCount = farmerListings.filter(l => l.status === 'price_offered').length;
  const processingCount = farmerListings.filter(l => isListingProcessing(l)).length;
  const completedCount = farmerListings.filter(l => isListingCompleted(l)).length;

  const tabs = [
    { id: 'listed', label: 'My Listed Crops', count: listedCount, icon: '🌱' },
    { id: 'appointments', label: 'Society Appointments', count: appointmentsCount, icon: '📅' },
    { id: 'offers', label: 'Society Price Offers', count: offersCount, icon: '💰' },
    { id: 'processing', label: 'In Processing / Live', count: processingCount, icon: '🏭' },
    { id: 'completed', label: 'Completed', count: completedCount, icon: '✅' },
  ];

  const getFilteredListings = () => {
    if (activeTab === 'listed') return farmerListings.filter(l => l.status === 'listed');
    if (activeTab === 'appointments') return farmerListings.filter(l => l.status === 'society_requested');
    if (activeTab === 'offers') return farmerListings.filter(l => l.status === 'price_offered');
    if (activeTab === 'processing') return farmerListings.filter(l => isListingProcessing(l));
    if (activeTab === 'completed') return farmerListings.filter(l => isListingCompleted(l));
    return [];
  };

  const currentListings = getFilteredListings();

  const handleFarmerAction = async (id, action, payload = {}) => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/${id}/${action}`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Refresh listings
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/my/listings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFarmerListings(data);
      const actionMsg = action === 'mark-delivered'
        ? 'Crop successfully marked as delivered to society!'
        : payload.action === 'accept'
          ? 'Society price offer accepted successfully!'
          : 'Society price offer rejected.';
      setActionModal({ show: true, type: 'success', message: actionMsg });
    } catch (err) {
      console.error(err);
      setActionModal({ show: true, type: 'error', message: 'Failed to update: ' + (err.response?.data?.message || err.message) });
    }
  };

  const emptyInfo = {
    listed: {
      icon: '🌱',
      title: 'No Listed Crops',
      desc: "You don't have any newly listed crops waiting for society review.",
      showAdd: true
    },
    appointments: {
      icon: '📅',
      title: 'No Drop-off Appointments',
      desc: "You don't have any scheduled appointments from Cooperative Societies at the moment.",
      showAdd: false
    },
    offers: {
      icon: '💰',
      title: 'No Price Offers to Review',
      desc: "You don't have any pending price offers from Societies waiting for your review.",
      showAdd: false
    },
    processing: {
      icon: '🏭',
      title: 'No Crops In Processing',
      desc: "None of your crops are currently in inspection, grading, or procurement processing.",
      showAdd: false
    },
    completed: {
      icon: '✅',
      title: 'No Completed Sales',
      desc: "You haven't completed any crop sales or closed listings yet.",
      showAdd: false
    }
  }[activeTab] || {
    icon: '🌾',
    title: 'No listings found',
    desc: 'No crops found in this section.',
    showAdd: false
  };

  // Workflow Pipeline Helper for In Processing & Live Crops
  const getWorkflowDetails = (listing) => {
    const steps = [
      { id: 'delivered', label: 'Delivered', icon: '🚚', desc: 'At Society' },
      { id: 'inspected', label: 'Inspected', icon: '🔍', desc: 'QC Checked' },
      { id: 'graded', label: 'Graded', icon: '🧪', desc: 'Lab Grade' },
      { id: 'price_agreed', label: 'Price Agreed', icon: '🤝', desc: 'Offer Locked' },
      { id: 'live', label: 'Market Live', icon: '🌐', desc: 'Active Bidding' }
    ];

    let currentStepIdx = 0;
    let statusTitle = '';
    let statusDesc = '';
    let badgeText = '';
    let badgeColor = '';
    let badgeBg = '';
    let whatHappenedItems = [];
    let nextAction = '';

    switch (listing.status) {
      case 'farmer_delivered':
        currentStepIdx = 0;
        statusTitle = 'Crop Received at Society Center';
        statusDesc = 'Your harvest has been safely received and logged into the society procurement register.';
        badgeText = 'Delivered to Society';
        badgeColor = '#92400e';
        badgeBg = '#fef3c7';
        whatHappenedItems = [
          { label: 'Receipt Status', value: 'Logged at Collection Center' },
          { label: 'Received Quantity', value: `${listing.quantity} ${listing.unit}` },
          { label: 'Procuring Center', value: listing.societyId?.companyName || listing.societyId?.name || 'Local Cooperative Society' },
          { label: 'Log Date', value: listing.updatedAt ? new Date(listing.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recently' }
        ];
        nextAction = 'Society quality inspection officer is scheduling physical verification of moisture, cleanliness, and grain health.';
        break;

      case 'inspected':
        currentStepIdx = 1;
        statusTitle = 'Physical Inspection Completed';
        statusDesc = 'The society inspection officer completed physical QC checks on moisture, impurities, and grain quality.';
        badgeText = 'Inspected';
        badgeColor = '#0369a1';
        badgeBg = '#e0f2fe';
        whatHappenedItems = [
          { label: 'Inspection Status', value: 'Passed Physical QC' },
          { label: 'Produce Condition', value: listing.inspectionDetails?.condition || 'Sound & Clean' },
          { label: 'Moisture Level', value: listing.inspectionDetails?.moisture ? `${listing.inspectionDetails.moisture}` : 'Safe (< 12%)' },
          { label: 'Impurities / Foreign Matter', value: listing.inspectionDetails?.impurities || 'Minimal / Standard' },
          { label: 'Officer Remarks', value: listing.inspectionDetails?.remarks || 'Physical verification approved by Society Inspector' }
        ];
        nextAction = 'QC Lab is testing grading parameters to assign official Grade (A/B/C) and formulate your final price offer.';
        break;

      case 'graded':
        currentStepIdx = 2;
        statusTitle = `Official Quality Grade: Grade ${listing.qualityGrade || 'Assigned'}`;
        statusDesc = `Your harvest has undergone laboratory grading and has been certified as Grade ${listing.qualityGrade || 'Standard'}.`;
        badgeText = `Graded (${listing.qualityGrade || 'Standard'})`;
        badgeColor = '#6d28d9';
        badgeBg = '#ede9fe';
        whatHappenedItems = [
          { label: 'Assigned Quality Grade', value: `Grade ${listing.qualityGrade || 'Standard'}` },
          { label: 'Physical QC', value: 'Completed & Approved' },
          { label: 'Condition Verified', value: listing.inspectionDetails?.condition || 'Clean & Healthy' },
          { label: 'Grading Authority', value: listing.societyId?.companyName || listing.societyId?.name || 'Society QC Lab' }
        ];
        nextAction = 'Society management is comparing final offer against your asking price.';
        break;

      case 'farmer_accepted_price':
        currentStepIdx = 3;
        statusTitle = `Price Agreed: ₹${(listing.priceBreakdown?.finalSuggestedPrice || listing.expectedPrice || listing.askingPrice)?.toLocaleString('en-IN')}/${listing.unit}`;
        statusDesc = 'The procurement price condition has been locked with the Cooperative Society and proceeds directly to the marketplace.';
        badgeText = 'Price Locked';
        badgeColor = '#15803d';
        badgeBg = '#dcfce7';
        whatHappenedItems = [
          { label: 'Agreed Purchase Rate', value: `₹${(listing.priceBreakdown?.finalSuggestedPrice || listing.expectedPrice || listing.askingPrice)?.toLocaleString('en-IN')} / ${listing.unit}` },
          { label: 'Estimated Total Lot Value', value: `₹${(((listing.priceBreakdown?.finalSuggestedPrice || listing.expectedPrice || listing.askingPrice) || 0) * (listing.quantity || 1)).toLocaleString('en-IN')}` },
          { label: 'Certified Quality', value: `Grade ${listing.qualityGrade || 'Standard'}` },
          { label: 'Procuring Partner', value: listing.societyId?.companyName || listing.societyId?.name || 'Cooperative Society' }
        ];
        nextAction = 'Listing is being published directly to the KrushiBazaar marketplace for verified buyers.';
        break;

      case 'packaged':
      case 'in_warehouse':
      case 'published':
        currentStepIdx = 4;
        statusTitle = 'Live on Marketplace for Buyer Bidding';
        statusDesc = 'Your crop is actively featured to verified corporate buyers and mills on the KrushiBazaar trading floor.';
        badgeText = 'Live on Market';
        badgeColor = '#15803d';
        badgeBg = '#dcfce7';
        whatHappenedItems = [
          { label: 'Marketplace Visibility', value: '🟢 Actively Listed to Buyers' },
          { label: 'Certified Grade', value: `Grade ${listing.qualityGrade || 'A'}` },
          { label: 'Floor Rate', value: `₹${(listing.expectedPrice || listing.askingPrice)?.toLocaleString('en-IN')} / ${listing.unit}` },
          { label: 'Buyer Interest', value: `${listing.viewCount || 0} views • ${listing.offerCount || 0} bids` }
        ];
        nextAction = 'Once a buyer purchases, transparent 3-party payment tracking will initiate with your society.';
        break;

      default:
        currentStepIdx = 0;
        statusTitle = 'Processing Crop';
        statusDesc = 'Crop is in progress with the Cooperative Society.';
        badgeText = listing.status?.toUpperCase() || 'In Progress';
        badgeColor = '#475569';
        badgeBg = '#f1f5f9';
        whatHappenedItems = [
          { label: 'Current Status', value: listing.status || 'Active' },
          { label: 'Quantity', value: `${listing.quantity} ${listing.unit}` }
        ];
        nextAction = 'Society will update the next milestone shortly.';
    }

    return {
      steps,
      currentStepIdx,
      statusTitle,
      statusDesc,
      badgeText,
      badgeColor,
      badgeBg,
      whatHappenedItems,
      nextAction
    };
  };

  return (
    <div className="my-listings-page animate-fade-in">
      {/* Sticky Header: Page Title + Add Crop + Tabs */}
      <div className="my-listings-sticky-header">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">🌾 My Listings</h1>
            <p className="page-subtitle">Manage your crop listings, drop-off appointments, and price offers</p>
          </div>
          <Link to="/farmer/create-listing" className="btn btn-primary">➕ Add Crop</Link>
        </div>

        <div className="tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="tab-icon">{tab.icon}</span>
              <span className="tab-label">{tab.label}</span>
              <span className="tab-count-badge">({tab.count})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Activity Context Banners */}
      {activeTab === 'appointments' && (
        <div className="activity-info-banner banner-appointments">
          <div className="banner-icon">📅</div>
          <div className="banner-text">
            <h4>Society Drop-off Appointments ({appointmentsCount})</h4>
            <p>The Cooperative Society has scheduled drop-off appointments to inspect and grade your harvest. Please deliver your produce to the designated center, then click <strong>Mark as Delivered</strong>.</p>
          </div>
        </div>
      )}

      {activeTab === 'offers' && (
        <div className="activity-info-banner banner-offers">
          <div className="banner-icon">💰</div>
          <div className="banner-text">
            <h4>Society Final Price Offers ({offersCount})</h4>
            <p>The Society has completed laboratory grading for your delivered crops. Review the suggested price offer and quality breakdown below, then click <strong>Accept Offer</strong> to proceed with sale or <strong>Reject</strong>.</p>
          </div>
        </div>
      )}

      {activeTab === 'listed' && (
        <div className="activity-info-banner banner-listed">
          <div className="banner-icon">🌱</div>
          <div className="banner-text">
            <h4>My Listed Crops ({listedCount})</h4>
            <p>Your newly created crop listings published and waiting for Cooperative Societies to review and schedule procurement drop-offs.</p>
          </div>
        </div>
      )}

      {activeTab === 'processing' && (
        <div className="activity-info-banner banner-processing">
          <div className="banner-icon">🏭</div>
          <div className="banner-text">
            <h4>In Processing & Live on Marketplace ({processingCount})</h4>
            <p>Track your crops through society reception, quality grading, price agreement, and live marketplace selling.</p>
          </div>
        </div>
      )}

      {currentListings.length > 0 ? (
        <div className="listings-list">
          {currentListings.map(listing => {
            const catIcon = cropCategories.find(c => listing.cropCategory?.toLowerCase().includes(c.name.toLowerCase().split(' ')[0]))?.icon || '🌱';

            if (activeTab === 'processing') {
              const wf = getWorkflowDetails(listing);
              return (
                <div key={listing._id} className="processing-workflow-card card">
                  {/* Card Top Row: Overview */}
                  <div className="processing-card-header">
                    <div className="listing-row-icon">{catIcon}</div>
                    <div className="listing-row-info">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '700' }}>
                          {listing.cropName}{listing.cropVariety ? ` — ${listing.cropVariety}` : ''}
                        </h4>
                        <span className="badge" style={{ background: wf.badgeBg, color: wf.badgeColor, fontWeight: '700', padding: '4px 10px', borderRadius: '12px', fontSize: '0.78rem' }}>
                          {wf.badgeText}
                        </span>
                      </div>
                      <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        📍 {listing.pickupLocation?.taluka ? `${listing.pickupLocation.taluka}, ` : ''}{listing.pickupLocation?.district || 'Location'} • ⚖️ <strong>{listing.quantity} {listing.unit}</strong>
                      </p>
                    </div>

                    <div className="listing-row-price">
                      <div style={{ fontSize: '0.72rem', color: '#15803d', fontWeight: '700', textTransform: 'uppercase' }}>
                        {['farmer_accepted_price', 'packaged', 'in_warehouse', 'published'].includes(listing.status) ? 'Agreed Rate' : 'Expected Rate'}
                      </div>
                      <span className="price-tag" style={{ color: '#15803d' }}>₹{listing.expectedPrice?.toLocaleString('en-IN')}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>/{listing.unit}</span>
                    </div>

                    <div className="listing-row-stats hide-mobile">
                      <span>👁️ {listing.viewCount} views</span>
                      <span>💰 {listing.offerCount} offers</span>
                    </div>
                  </div>

                  {/* Workflow Multi-Step Stepper */}
                  <div className="workflow-stepper-container">
                    <div className="workflow-stepper-track">
                      {wf.steps.map((st, idx) => {
                        const isCompleted = idx < wf.currentStepIdx;
                        const isCurrent = idx === wf.currentStepIdx;
                        const isUpcoming = idx > wf.currentStepIdx;

                        return (
                          <div key={st.id} className={`workflow-step-item ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''} ${isUpcoming ? 'upcoming' : ''}`}>
                            <div className="step-node-wrapper">
                              <div className="step-circle" title={`${st.label}: ${st.desc}`}>
                                {isCompleted ? '✓' : st.icon}
                              </div>
                              {idx < wf.steps.length - 1 && (
                                <div className={`step-connector-line ${idx < wf.currentStepIdx ? 'line-completed' : ''}`} />
                              )}
                            </div>
                            <div className="step-label-wrapper">
                              <span className="step-label-title">{st.label}</span>
                              <span className="step-label-desc">{st.desc}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* "What Happened & What's Next" Details Box */}
                  <div className="workflow-details-box">
                    <div className="workflow-details-header">
                      <div className="milestone-title">
                        <span className="milestone-pin">📍</span>
                        <span><strong>Current Milestone:</strong> {wf.statusTitle}</span>
                      </div>
                      <div className="milestone-badge">
                        Step {wf.currentStepIdx + 1} of {wf.steps.length}
                      </div>
                    </div>
                    <p className="milestone-desc">{wf.statusDesc}</p>

                    {/* What Happened So Far Grid */}
                    <div className="what-happened-section">
                      <div className="section-label">📋 What Happened So Far:</div>
                      <div className="what-happened-grid">
                        {wf.whatHappenedItems.map((item, i) => (
                          <div key={i} className="happened-chip">
                            <span className="happened-key">{item.label}</span>
                            <span className="happened-val">{item.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* What's Next Callout */}
                    <div className="whats-next-callout">
                      <span className="next-icon">⏩</span>
                      <div className="next-text">
                        <strong>What Happens Next:</strong> {wf.nextAction}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div key={listing._id} className="listing-row card">
                <div className="listing-row-icon">{catIcon}</div>
                <div className="listing-row-info">
                  <h4>{listing.cropName}{listing.cropVariety && listing.cropVariety.trim() && listing.cropVariety !== '-' ? ` — ${listing.cropVariety.trim()}` : ''}</h4>
                  <p>📍 {listing.pickupLocation?.taluka ? `${listing.pickupLocation.taluka}, ` : ''}{listing.pickupLocation?.district || 'Location'} • ⚖️ <strong>{listing.quantity} {listing.unit}</strong></p>

                  {listing.inspectionDetails?.appointmentDate && (
                    <div style={{ marginTop: '6px' }}>
                      <span 
                        className="appointment-date-pill"
                        style={{ 
                          background: '#eef2ff', 
                          color: '#4338ca', 
                          padding: '4px 10px', 
                          borderRadius: '8px', 
                          fontSize: '0.78rem', 
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          border: '1px solid #e0e7ff'
                        }}
                      >
                        🗓️ <span><strong>Appointment:</strong> {new Date(listing.inspectionDetails.appointmentDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} at {listing.inspectionDetails.appointmentTime || '11:00 AM - 01:00 PM'}</span>
                      </span>
                    </div>
                  )}
                </div>

                <div className="listing-row-price">
                  <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {listing.status === 'price_offered' ? 'Society Offer' : 'ASKING PRICE'}
                  </div>
                  <div className="price-tag" style={{ color: '#15803d', fontWeight: '800', fontSize: '1.25rem' }}>
                    ₹{(listing.askingPrice || listing.expectedPrice)?.toLocaleString('en-IN')}
                    <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: '500' }}>/{listing.unit}</span>
                  </div>
                </div>

                <div className="listing-row-stats" style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.82rem', color: '#475569' }}>
                  <span>👁️ {listing.viewCount || 0}</span>
                  <span>💰 {listing.offerCount || 0} offers</span>
                </div>

                <div className="listing-row-status">
                  {(listing.status === 'sold' || listing.hasBuyerOrder || listing.isSold) ? (
                    <span className="badge" style={{ background: '#16a34a', color: 'white', fontWeight: '700' }}>🎉 SOLD TO BUYER</span>
                  ) : (
                    <>
                      {listing.status === 'listed' && <span className="badge" style={{ background: '#FFF3E0', color: '#F57C00' }}>Listed (Waiting for Society)</span>}
                      {listing.status === 'farmer_delivered' && <span className="badge" style={{ background: '#E8F5E9', color: '#388E3C' }}>Delivered to Society</span>}
                      {listing.status === 'inspected' && <span className="badge" style={{ background: '#E8F5E9', color: '#388E3C' }}>Inspected</span>}
                      {listing.status === 'graded' && <span className="badge" style={{ background: '#ede9fe', color: '#6d28d9', border: '1px solid #ddd6fe' }}>Graded ({listing.qualityGrade})</span>}
                      {listing.status === 'price_offered' && <span className="badge" style={{ background: '#FFD54F', color: '#FF6F00', fontWeight: '700' }}>Final Offer: ₹{listing.expectedPrice}</span>}
                      {listing.status === 'farmer_accepted_price' && <span className="badge" style={{ background: '#E8F5E9', color: '#388E3C' }}>Offer Accepted</span>}
                      {listing.status === 'farmer_rejected_price' && <span className="badge" style={{ background: '#FFEBEE', color: '#D32F2F' }}>Offer Rejected</span>}
                      {listing.status === 'packaged' && <span className="badge" style={{ background: '#E8F5E9', color: '#388E3C' }}>Packaged</span>}
                      {listing.status === 'in_warehouse' && <span className="badge" style={{ background: '#E3F2FD', color: '#1976D2' }}>In Warehouse</span>}
                      {listing.status === 'published' && <span className="badge badge-green">Live on Market</span>}
                      {listing.status === 'rejected' && <span className="badge" style={{ background: '#FFEBEE', color: '#D32F2F' }}>Rejected</span>}
                      {['expired', 'archived', 'paused'].includes(listing.status) && <span className="badge" style={{ background: '#eee', color: '#666' }}>{listing.status.toUpperCase()}</span>}
                    </>
                  )}
                </div>

                <div className="listing-row-actions">
                  {(listing.status === 'sold' || listing.hasBuyerOrder || listing.isSold) && (
                    <Link
                      to={listing.order?._id 
                        ? `/farmer/transactions?orderId=${listing.order._id}&listingId=${listing._id}` 
                        : `/farmer/transactions?listingId=${listing._id}`}
                      className="btn-action"
                      style={{
                        background: '#ecfdf5',
                        color: '#065f46',
                        border: '1px solid #a7f3d0',
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontWeight: '600',
                        padding: '7px 14px',
                        borderRadius: '8px',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      💳 View Payment
                    </Link>
                  )}
                  {listing.status === 'society_requested' && (
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-action btn-pass-details"
                        style={{ 
                          background: '#eef2ff', 
                          color: '#4338ca', 
                          border: '1px solid #c7d2fe', 
                          display: 'inline-flex', 
                          alignItems: 'center', 
                          gap: '6px',
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          padding: '8px 16px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                        onClick={() => setSelectedAppointmentPass(listing)}
                      >
                        📋 Pass & Details
                      </button>
                      <button
                        type="button"
                        className="btn-action btn-mark-delivered edit"
                        style={{ 
                          background: '#16a34a', 
                          color: '#ffffff', 
                          border: 'none',
                          display: 'inline-flex', 
                          alignItems: 'center', 
                          gap: '6px',
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          padding: '8px 18px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          boxShadow: '0 2px 4px rgba(22, 163, 74, 0.25)',
                          transition: 'all 0.15s ease'
                        }}
                        onClick={() => handleFarmerAction(listing._id, 'mark-delivered')}
                      >
                        🚚 Mark Delivered
                      </button>
                    </div>
                  )}
                  {listing.status === 'price_offered' && (
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        className="btn-action edit"
                        style={{ background: '#16a34a', color: 'white' }}
                        onClick={() => handleFarmerAction(listing._id, 'respond-offer', { action: 'accept' })}
                      >
                        Accept Offer
                      </button>
                      <button
                        className="btn-action delete"
                        onClick={() => handleFarmerAction(listing._id, 'respond-offer', { action: 'reject' })}
                      >
                        Reject
                      </button>
                      {listing.priceBreakdown && (
                        <button
                          className="btn-action"
                          style={{ background: '#E3F2FD', color: '#1976D2' }}
                          onClick={() => setViewBreakdownModal(listing)}
                        >
                          View Breakdown
                        </button>
                      )}
                    </div>
                  )}
                  {['listed'].includes(listing.status) && (
                    <>
                      <button className="btn-action edit" onClick={() => handleEdit(listing)}>Edit</button>
                      <button className="btn-action delete" onClick={() => handleDeleteClick(listing._id)}>Delete</button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">
            {emptyInfo.icon}
          </div>
          <h3>{emptyInfo.title}</h3>
          <p>{emptyInfo.desc}</p>
          {emptyInfo.showAdd && (
            <Link to="/farmer/create-listing" className="btn btn-primary" style={{ marginTop: '24px', padding: '12px 24px', fontSize: '1rem', borderRadius: '12px' }}>
              ➕ Add Crop
            </Link>
          )}
        </div>
      )}

      {/* Premium Delete Confirmation Modal */}
      {itemToDelete && (
        <div className="premium-modal-overlay">
          <div className="premium-modal-content">
            <div className="modal-icon warning">⚠️</div>
            <h3>Delete Listing</h3>
            <p>Are you sure you want to permanently delete this listing? This action cannot be undone.</p>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setItemToDelete(null)} disabled={deleteLoading}>Cancel</button>
              <button className="btn" style={{ backgroundColor: '#ef4444', color: 'white', border: 'none' }} onClick={confirmDelete} disabled={deleteLoading}>
                {deleteLoading ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Breakdown Modal */}
      {viewBreakdownModal && viewBreakdownModal.priceBreakdown && (
        <div className="premium-modal-overlay" onClick={() => setViewBreakdownModal(null)}>
          <div className="premium-modal-content" style={{ maxWidth: '500px', textAlign: 'left' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: '15px' }}>Price Offer Breakdown</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
              {viewBreakdownModal.priceBreakdown.justificationText}
            </p>

            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 20px 0', background: '#f8fafc', borderRadius: '8px', padding: '15px' }}>
              <li style={{ padding: '8px 0', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between' }}>
                <span>Base Market Rate</span>
                <strong>₹{viewBreakdownModal.priceBreakdown.baseRate}/q</strong>
              </li>
              <li style={{ padding: '8px 0', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between' }}>
                <span>Grade Quality Premium</span>
                <strong>{viewBreakdownModal.priceBreakdown.gradePremium}</strong>
              </li>
              <li style={{ padding: '8px 0', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between' }}>
                <span>Market Demand Trend</span>
                <strong>{viewBreakdownModal.priceBreakdown.demandAdjustment}</strong>
              </li>
              {viewBreakdownModal.priceBreakdown.qualityDeduction !== "No Deductions" && (
                <li style={{ padding: '8px 0', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', color: '#ef4444' }}>
                  <span>Inspection Deduction</span>
                  <strong>{viewBreakdownModal.priceBreakdown.qualityDeduction}</strong>
                </li>
              )}
              <li style={{ padding: '12px 0 4px 0', display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', color: 'var(--primary)' }}>
                <strong>Final Offer Price</strong>
                <strong>₹{viewBreakdownModal.priceBreakdown.finalSuggestedPrice}/{viewBreakdownModal.unit}</strong>
              </li>
            </ul>

            <div className="modal-actions" style={{ justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={() => setViewBreakdownModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Premium Action Response Modal */}
      {actionModal.show && (
        <div className="premium-modal-overlay">
          <div className="premium-modal-content">
            <div className={`modal-icon ${actionModal.type}`}>
              {actionModal.type === 'success' ? '✅' : actionModal.type === 'error' ? '❌' : 'ℹ️'}
            </div>
            <h3>{actionModal.type === 'success' ? 'Success!' : actionModal.type === 'error' ? 'Error' : 'Notice'}</h3>
            <p>{actionModal.message}</p>
            <div className="modal-actions" style={{ justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={() => setActionModal({ show: false, type: '', message: '' })}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Crop Modal */}
      <EditCropModal
        isOpen={!!editingCrop}
        crop={editingCrop}
        onClose={() => setEditingCrop(null)}
        onUpdated={(updatedCrop) => {
          setFarmerListings(prev => prev.map(l => l._id === updatedCrop._id ? updatedCrop : l));
          setActionModal({ show: true, type: 'success', message: `${updatedCrop.cropName} listing has been updated successfully!` });
        }}
      />

      {/* Appointment Pass & Guidelines Modal */}
      <AppointmentPassModal
        isOpen={!!selectedAppointmentPass}
        listing={selectedAppointmentPass}
        onClose={() => setSelectedAppointmentPass(null)}
        user={user}
      />
    </div>
  );
}
