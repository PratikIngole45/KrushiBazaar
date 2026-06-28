import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { cropCategories } from '../../data/mockData';
import './Marketplace.css';

export default function SavedListings() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSavedListings = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/saved-listings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setListings(data);
    } catch (error) {
      console.error('Failed to fetch saved listings', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSavedListings();
  }, []);

  const handleUnsave = async (e, id) => {
    e.preventDefault(); // Prevent navigating to crop detail page
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/saved-listings/${id}/toggle`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setListings(prev => prev.filter(l => l._id !== id));
    } catch (error) {
      console.error('Failed to unsave listing', error);
    }
  };

  const getTimeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  if (loading) return <div className="spinner" style={{ margin: '40px auto' }}></div>;

  return (
    <div className="saved-listings-page animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">♡ Saved Listings</h1>
        <p className="page-subtitle">Your favorited crops, all in one place</p>
      </div>

      {listings.length > 0 ? (
        <div className="crop-cards-grid">
          {listings.map((listing) => (
            <Link to={`/buyer/crop/${listing._id}`} key={listing._id} className="crop-card card">
              <div className="crop-card-image">
                <div className="crop-card-img-placeholder">
                  {cropCategories.find(c => listing.cropCategory.toLowerCase().includes(c.name.toLowerCase().split(' ')[0]))?.icon || '🌱'}
                </div>
                {listing.isOrganic && <span className="organic-badge">🌿 Organic</span>}
                <span className="quality-badge">{listing.qualityGrade}</span>
                <button 
                  className="btn-icon" 
                  style={{ position: 'absolute', top: 10, right: 10, background: '#fff', borderRadius: '50%', color: 'var(--error)' }}
                  onClick={(e) => handleUnsave(e, listing._id)}
                  title="Remove from saved"
                >
                  ♥
                </button>
              </div>
              <div className="crop-card-body">
                <div className="crop-card-header">
                  <h3 className="crop-card-title">{listing.cropName}</h3>
                  <span className="crop-card-variety">{listing.cropVariety}</span>
                </div>
                <div className="crop-card-location">
                  📍 {listing.pickupLocation?.taluka}, {listing.pickupLocation?.district}, {listing.pickupLocation?.state?.substring(0, 3).toUpperCase()}
                </div>
                <div className="crop-card-price">
                  <span className="price-tag">₹{listing.expectedPrice?.toLocaleString('en-IN')}</span>
                  <span className="price-unit">/{listing.unit}</span>
                </div>
                <div className="crop-card-meta">
                  <span>📦 {listing.quantity} {listing.unit}</span>
                </div>
                <div className="crop-card-farmer">
                  <div className="avatar-placeholder" style={{ width: '28px', height: '28px', fontSize: '0.7rem', background: '#e8f5e9', color: '#2e7d32' }}>
                    {listing.farmerId?.fullName?.[0] || 'F'}
                  </div>
                  <span className="farmer-name">{listing.farmerId?.fullName || 'Farmer'}</span>
                  <span className="verified-tick">✓</span>
                </div>
                <div className="crop-card-time">
                  🕐 {getTimeAgo(listing.createdAt)}
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div style={{
          padding: '60px 20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          background: '#ffffff',
          borderRadius: '1.5rem',
          border: '1px solid rgba(230, 230, 235, 0.8)',
          boxShadow: '0 4px 15px rgba(0, 0, 0, 0.02)',
          margin: '20px 0'
        }}>
          <div style={{
            width: '100px',
            height: '100px',
            background: 'linear-gradient(135deg, #fdfbfb 0%, #ebedee 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '3.5rem',
            marginBottom: '20px',
            boxShadow: '0 10px 20px rgba(0,0,0,0.04)'
          }}>
            🤍
          </div>
          <h3 style={{ fontSize: '1.8rem', color: 'var(--text-primary)', marginBottom: '12px', fontWeight: '800' }}>No saved crops</h3>
          <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', maxWidth: '400px', lineHeight: '1.6', marginBottom: '24px' }}>
            You haven't favorited any listings yet. Browse the marketplace and tap the heart icon to save crops you like!
          </p>
          <Link to="/buyer/marketplace" className="btn btn-primary" style={{ padding: '12px 24px', borderRadius: '50px', fontSize: '1.05rem', fontWeight: '600' }}>
            Browse Marketplace
          </Link>
        </div>
      )}
    </div>
  );
}
