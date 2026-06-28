import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { cropCategories } from '../../data/mockData';
import './MyListings.css';

export default function MyListings() {
  const [activeTab, setActiveTab] = useState('active');
  const [farmerListings, setFarmerListings] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Custom Modal States
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [actionModal, setActionModal] = useState({ show: false, type: '', message: '' });

  useEffect(() => {
    const fetchMyListings = async () => {
      setLoading(true);
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/my/listings`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setFarmerListings(data);
      } catch (err) {
        console.error(err);
        setFarmerListings([]);
      } finally {
        setLoading(false);
      }
    };
    fetchMyListings();
  }, []);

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
    { id: 'active', label: 'Active', count: farmerListings.filter(l => l.status === 'active').length },
    { id: 'sold', label: 'Sold', count: farmerListings.filter(l => l.status === 'sold').length },
    { id: 'expired', label: 'Expired', count: farmerListings.filter(l => l.status === 'expired').length },
  ];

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

      {activeTab === 'active' && farmerListings.length > 0 ? (
        <div className="listings-list">
          {farmerListings.map(listing => {
            const catIcon = cropCategories.find(c => listing.cropCategory?.toLowerCase().includes(c.name.toLowerCase().split(' ')[0]))?.icon || '🌱';
            return (
              <div key={listing._id} className="listing-row card">
                <div className="listing-row-icon">{catIcon}</div>
                <div className="listing-row-info">
                  <h4>{listing.cropName} — {listing.cropVariety}</h4>
                  <p>📍 {listing.pickupLocation?.taluka}, {listing.pickupLocation?.district} • {listing.quantity} {listing.unit}</p>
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
                  <span className="badge badge-green">Active</span>
                </div>
                <div className="listing-row-actions">
                  <button className="btn-action edit" onClick={handleEdit}>Edit</button>
                  <button className="btn-action delete" onClick={() => handleDeleteClick(listing._id)}>Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">
            {activeTab === 'active' ? '🌱' : activeTab === 'sold' ? '💰' : '⏳'}
          </div>
          <h3>No {activeTab} listings found</h3>
          <p>
            {activeTab === 'active' ? "You don't have any active crop listings at the moment." : 
             activeTab === 'sold' ? "You haven't sold any crops yet. Keep tracking your active listings!" :
             "None of your listings have expired yet."}
          </p>
          {activeTab === 'active' && (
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
