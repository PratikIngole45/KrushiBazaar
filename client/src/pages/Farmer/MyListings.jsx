import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { cropCategories } from '../../data/mockData';
import { useAuth } from '../../context/AuthContext';
import './MyListings.css';

export default function MyListings() {
  const { user, socket } = useAuth();
  const [activeTab, setActiveTab] = useState('listed');
  const [farmerListings, setFarmerListings] = useState([]);
  const [loading, setLoading] = useState(false);

  // Custom Modal States
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [actionModal, setActionModal] = useState({ show: false, type: '', message: '' });
  const [viewBreakdownModal, setViewBreakdownModal] = useState(null);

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

  const handleEdit = () => {
    setActionModal({ show: true, type: 'info', message: 'Edit functionality will be available in the upcoming version!' });
  };

  const tabs = [
    { id: 'listed', label: 'My Market Listings', count: farmerListings.filter(l => l.status === 'listed').length },
    { id: 'processing', label: 'In Processing / Live', count: farmerListings.filter(l => ['farmer_delivered', 'inspected', 'graded', 'farmer_accepted_price', 'packaged', 'in_warehouse', 'published'].includes(l.status)).length },
    { id: 'requests', label: 'Action Required', count: farmerListings.filter(l => ['society_requested', 'price_offered'].includes(l.status)).length },
    { id: 'completed', label: 'Completed', count: farmerListings.filter(l => ['sold', 'expired', 'archived', 'paused', 'rejected', 'farmer_rejected_price'].includes(l.status)).length },
  ];

  const getFilteredListings = () => {
    if (activeTab === 'listed') return farmerListings.filter(l => l.status === 'listed');
    if (activeTab === 'requests') return farmerListings.filter(l => ['society_requested', 'price_offered'].includes(l.status));
    if (activeTab === 'processing') return farmerListings.filter(l => ['farmer_delivered', 'inspected', 'graded', 'farmer_accepted_price', 'packaged', 'in_warehouse', 'published'].includes(l.status));
    if (activeTab === 'completed') return farmerListings.filter(l => ['sold', 'expired', 'archived', 'paused', 'rejected', 'farmer_rejected_price'].includes(l.status));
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
      setActionModal({ show: true, type: 'success', message: 'Successfully updated status!' });
    } catch (err) {
      console.error(err);
      setActionModal({ show: true, type: 'error', message: 'Failed to update: ' + (err.response?.data?.message || err.message) });
    }
  };

  return (
    <div className="my-listings-page animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">🌾 My Listings</h1>
          <p className="page-subtitle">Manage your crop listings</p>
        </div>
        <Link to="/farmer/create-listing" className="btn btn-primary">➕ New Listing</Link>
      </div>

      <div className="tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {currentListings.length > 0 ? (
        <div className="listings-list">
          {currentListings.map(listing => {
            const catIcon = cropCategories.find(c => listing.cropCategory?.toLowerCase().includes(c.name.toLowerCase().split(' ')[0]))?.icon || '🌱';
            return (
              <div key={listing._id} className="listing-row card">
                <div className="listing-row-icon">{catIcon}</div>
                <div className="listing-row-info">
                  <h4>{listing.cropName} — {listing.cropVariety}</h4>
                  <p>📍 {listing.pickupLocation?.taluka}, {listing.pickupLocation?.district} • {listing.quantity} {listing.unit}</p>
                  {listing.inspectionDetails?.appointmentDate && (
                    <div style={{ marginTop: '5px', fontSize: '0.8rem', background: '#eef2ff', color: '#4338ca', padding: '4px 8px', borderRadius: '4px', display: 'inline-block' }}>
                      📅 <strong>Appointment:</strong> {new Date(listing.inspectionDetails.appointmentDate).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })} at {listing.inspectionDetails.appointmentTime}
                    </div>
                  )}
                </div>
                <div className="listing-row-price">
                  <span className="price-tag">₹{listing.expectedPrice?.toLocaleString('en-IN')}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>/{listing.unit}</span>
                </div>
                <div className="listing-row-stats">
                  <span>👁️ {listing.viewCount}</span>
                  <span>💰 {listing.offerCount} offers</span>
                </div>
                <div className="listing-row-status">
                  {listing.status === 'listed' && <span className="badge" style={{background: '#FFF3E0', color: '#F57C00'}}>Listed (Waiting for Society)</span>}
                  {listing.status === 'society_requested' && <span className="badge" style={{background: '#FFEB3B', color: '#F57F17'}}>Society Requested</span>}
                  {listing.status === 'farmer_delivered' && <span className="badge" style={{background: '#E8F5E9', color: '#388E3C'}}>Delivered to Society</span>}
                  {listing.status === 'inspected' && <span className="badge" style={{background: '#E8F5E9', color: '#388E3C'}}>Inspected</span>}
                  {listing.status === 'graded' && <span className="badge" style={{background: '#E8F5E9', color: '#388E3C'}}>Graded ({listing.qualityGrade})</span>}
                  {listing.status === 'price_offered' && <span className="badge" style={{background: '#FFD54F', color: '#FF6F00'}}>Final Offer: ₹{listing.expectedPrice}</span>}
                  {listing.status === 'farmer_accepted_price' && <span className="badge" style={{background: '#E8F5E9', color: '#388E3C'}}>Offer Accepted</span>}
                  {listing.status === 'farmer_rejected_price' && <span className="badge" style={{background: '#FFEBEE', color: '#D32F2F'}}>Offer Rejected</span>}
                  {listing.status === 'packaged' && <span className="badge" style={{background: '#E8F5E9', color: '#388E3C'}}>Packaged</span>}
                  {listing.status === 'in_warehouse' && <span className="badge" style={{background: '#E3F2FD', color: '#1976D2'}}>In Warehouse</span>}
                  {listing.status === 'published' && <span className="badge badge-green">Live on Market</span>}
                  {listing.status === 'rejected' && <span className="badge" style={{background: '#FFEBEE', color: '#D32F2F'}}>Rejected</span>}
                  {['sold', 'expired', 'archived', 'paused'].includes(listing.status) && <span className="badge" style={{background: '#eee', color: '#666'}}>{listing.status.toUpperCase()}</span>}
                </div>
                <div className="listing-row-actions">
                  {listing.status === 'society_requested' && (
                    <button className="btn-action edit" onClick={() => handleFarmerAction(listing._id, 'mark-delivered')}>Mark as Delivered</button>
                  )}
                  {listing.status === 'price_offered' && (
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button className="btn-action edit" onClick={() => handleFarmerAction(listing._id, 'respond-offer', { action: 'accept' })}>Accept Offer</button>
                      <button className="btn-action delete" onClick={() => handleFarmerAction(listing._id, 'respond-offer', { action: 'reject' })}>Reject</button>
                      {listing.priceBreakdown && (
                        <button className="btn-action" style={{ background: '#E3F2FD', color: '#1976D2' }} onClick={() => setViewBreakdownModal(listing)}>View Breakdown</button>
                      )}
                    </div>
                  )}
                  {['listed'].includes(listing.status) && (
                    <>
                      <button className="btn-action edit" onClick={handleEdit}>Edit</button>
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
            {activeTab === 'listed' ? '🌱' : activeTab === 'requests' ? '⏳' : activeTab === 'processing' ? '🏭' : '💰'}
          </div>
          <h3>No listings found</h3>
          <p>
            {activeTab === 'listed' ? "You don't have any active crop listings at the moment." : 
             activeTab === 'requests' ? "You don't have any pending requests or offers from Societies." :
             activeTab === 'processing' ? "None of your crops are currently in processing." :
             "You haven't completed any sales yet."}
          </p>
          {activeTab === 'listed' && (
            <Link to="/farmer/create-listing" className="btn btn-primary" style={{ marginTop: '24px', padding: '12px 24px', fontSize: '1rem', borderRadius: '12px' }}>
              ➕ Create Your First Listing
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
    </div>
  );
}
