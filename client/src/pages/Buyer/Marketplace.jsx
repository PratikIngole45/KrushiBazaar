import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { cropCategories } from '../../data/mockData';
import { getStates, getDistricts } from '../../data/indianLocations';
import MarketplaceMap from '../../components/buyer/MarketplaceMap';
import './Marketplace.css';

// Haversine formula to calculate distance between two coordinates in km
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
}

export default function Marketplace() {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'map'
  const [userLocation, setUserLocation] = useState(null);

  const [filters, setFilters] = useState({
    category: '', state: '', district: '', organic: false, minPrice: '', maxPrice: '', maxDistance: ''
  });
  const [showFilters, setShowFilters] = useState(false);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);

  const states = getStates();
  const districts = getDistricts(filters.state);

  // Request user location on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.warn("Geolocation denied or failed:", error);
          // Fallback location or let it be null
        }
      );
    }
  }, []);

  const fetchListings = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (filters.category) params.append('category', filters.category);
      if (filters.organic) params.append('organic', 'true');

      // If distance filter is applied and user location is available
      if (filters.maxDistance && userLocation) {
        params.append('lat', userLocation.lat);
        params.append('lng', userLocation.lng);
        params.append('maxDistance', filters.maxDistance);
      }

      const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings?${params.toString()}`);

      // Calculate distance for each listing if user location is available
      if (userLocation) {
        data.forEach(listing => {
          const coords = listing.pickupLocation?.coordinates?.coordinates;
          if (coords && coords.length === 2) {
            listing.distanceKm = calculateDistance(userLocation.lat, userLocation.lng, coords[1], coords[0]);
          }
        });
      }

      setListings(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchListings();
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [search, filters.category, filters.organic, filters.maxDistance, userLocation]);

  const handleFilterChange = (e) => {
    const { name, value, type, checked } = e.target;
    const updates = { [name]: type === 'checkbox' ? checked : value };
    if (name === 'state') updates.district = '';
    setFilters(prev => ({ ...prev, ...updates }));
  };

  // Remaining filters applied locally
  const filteredListings = useMemo(() => {
    let results = [...listings];

    if (filters.state) results = results.filter(l => l.pickupLocation?.state === filters.state);
    if (filters.district) results = results.filter(l => l.pickupLocation?.district === filters.district);
    if (filters.minPrice) results = results.filter(l => l.expectedPrice >= Number(filters.minPrice));
    if (filters.maxPrice) results = results.filter(l => l.expectedPrice <= Number(filters.maxPrice));

    switch (sortBy) {
      case 'price-low': results.sort((a, b) => a.expectedPrice - b.expectedPrice); break;
      case 'price-high': results.sort((a, b) => b.expectedPrice - a.expectedPrice); break;
      case 'views': results.sort((a, b) => b.viewCount - a.viewCount); break;
      case 'nearest':
        results.sort((a, b) => (a.distanceKm || Infinity) - (b.distanceKm || Infinity));
        break;
      case 'recent': default: results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); break;
    }

    return results;
  }, [listings, sortBy, filters]);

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

  return (
    <div className="marketplace-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">🛒 Crop Marketplace</h1>
          <p className="page-subtitle">Browse fresh crops directly from verified farmers</p>
        </div>
      </div>

      {/* Search & Sort Bar */}
      <div className="marketplace-toolbar">
        <div className="search-wrapper" style={{ flex: 1, maxWidth: '500px' }}>
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search crops, farmer, location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="toolbar-actions">
          <div className="view-toggle">
            <button
              className={`btn btn-sm ${viewMode === 'list' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setViewMode('list')}
              style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0 }}
            >
              📋 List
            </button>
            <button
              className={`btn btn-sm ${viewMode === 'map' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setViewMode('map')}
              style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0, marginLeft: '-2px' }}
            >
              🗺️ Map
            </button>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => setShowFilters(!showFilters)}>
            🎛️ Filters {showFilters ? '▲' : '▼'}
          </button>
          <select className="form-select sort-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="recent">Recently Added</option>
            {userLocation && <option value="nearest">Nearest First</option>}
            <option value="price-low">Lowest Price</option>
            <option value="price-high">Highest Price</option>
            <option value="views">Most Viewed</option>
          </select>
        </div>
      </div>

      {/* Collapsible Filters */}
      {showFilters && (
        <div className="filters-panel card animate-fade-in">
          <div className="filters-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)', gap: 'var(--space-4)' }}>
            <div className="filter-item">
              <label className="filter-label">Category</label>
              <select name="category" className="form-select" value={filters.category} onChange={handleFilterChange}>
                <option value="">All</option>
                {cropCategories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
            </div>

            {userLocation ? (
              <div className="filter-item" style={{ gridColumn: 'span 2' }}>
                <label className="filter-label">Distance Radius (km)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input type="range" name="maxDistance" min="10" max="500" step="10" className="form-range" style={{ flex: 1 }} value={filters.maxDistance || 500} onChange={handleFilterChange} />
                  <span style={{ fontWeight: 600, minWidth: '50px' }}>{filters.maxDistance ? `${filters.maxDistance} km` : 'Any'}</span>
                </div>
              </div>
            ) : (
              <>
                <div className="filter-item">
                  <label className="filter-label">State</label>
                  <select name="state" className="form-select" value={filters.state} onChange={handleFilterChange}>
                    <option value="">All States</option>
                    {states.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="filter-item">
                  <label className="filter-label">District</label>
                  <select name="district" className="form-select" value={filters.district} onChange={handleFilterChange} disabled={!filters.state}>
                    <option value="">All Districts</option>
                    {districts.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </>
            )}

            <div className="filter-item">
              <label className="filter-label">Min Price (₹)</label>
              <input type="number" name="minPrice" className="form-input" placeholder="Min" value={filters.minPrice} onChange={handleFilterChange} />
            </div>
            <div className="filter-item">
              <label className="filter-label">Max Price (₹)</label>
              <input type="number" name="maxPrice" className="form-input" placeholder="Max" value={filters.maxPrice} onChange={handleFilterChange} />
            </div>
          </div>
          <div style={{ marginTop: 'var(--space-3)' }}>
            <label className="checkbox-label">
              <input type="checkbox" name="organic" checked={filters.organic} onChange={handleFilterChange} />
              🌿 Organic Only
            </label>
          </div>
        </div>
      )}

      {/* Results */}
      <div className="results-bar">
        <span className="results-count">
          <strong>{filteredListings.length}</strong> crops available
        </span>
      </div>

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto' }}></div>
        </div>
      ) : viewMode === 'map' ? (
        <MarketplaceMap listings={filteredListings} userLocation={userLocation} />
      ) : filteredListings.length > 0 ? (
        <div className="crop-cards-grid">
          {filteredListings.map((listing) => (
            <Link to={`/buyer/crop/${listing._id}`} key={listing._id} className="crop-card card">
              <div className="crop-card-image">
                <div className="crop-card-img-placeholder">
                  {cropCategories.find(c => listing.cropCategory.toLowerCase().includes(c.name.toLowerCase().split(' ')[0]))?.icon || '🌱'}
                </div>
                {listing.demandScore > 75 && <span className="badge badge-red" style={{ position: 'absolute', top: 10, right: 10, zIndex: 2, background: '#d32f2f', color: '#fff', fontSize: '0.75rem', padding: '4px 8px', borderRadius: '4px' }}>🔥 High Demand</span>}
                {listing.isOrganic && <span className="organic-badge">🌿 Organic</span>}
                <span className="quality-badge">{listing.qualityGrade}</span>
              </div>
              <div className="crop-card-body">
                <div className="crop-card-header">
                  <h3 className="crop-card-title">{listing.cropName}</h3>
                  <span className="crop-card-variety">{listing.cropVariety}</span>
                </div>
                <div className="crop-card-location">
                  📍 {listing.pickupLocation?.taluka}, {listing.pickupLocation?.district}, {listing.pickupLocation?.state?.substring(0, 3).toUpperCase()}
                  {listing.distanceKm && <span style={{ marginLeft: '8px', color: 'var(--green-600)', fontWeight: 600 }}>• {listing.distanceKm.toFixed(1)} km</span>}
                </div>
                <div className="crop-card-price">
                  <span className="price-tag">₹{listing.expectedPrice?.toLocaleString('en-IN')}</span>
                  <span className="price-unit">/{listing.unit}</span>
                </div>
                <div className="crop-card-meta">
                  <span>📦 {listing.quantity} {listing.unit}</span>
                  <span>👁️ {listing.viewCount}</span>
                </div>
                <div className="crop-card-farmer">
                  <div className="avatar-placeholder" style={{ width: '28px', height: '28px', fontSize: '0.7rem', background: '#e8f5e9', color: '#2e7d32' }}>
                    {listing.farmerId?.fullName?.[0] || 'F'}
                  </div>
                  <span className="farmer-name">{listing.farmerId?.fullName || 'Farmer'}</span>
                  <span className="verified-tick">✓</span>
                  <span className="farmer-rating">⭐ {listing.farmerId?.rating?.average || '4.5'}</span>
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
          padding: '40px 20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          background: '#ffffff',
          borderRadius: '1.5rem',
          border: '1px solid rgba(230, 230, 235, 0.8)',
          boxShadow: '0 4px 15px rgba(0, 0, 0, 0.02)',
          margin: '5px 0 10px 0',
          gridColumn: '1 / -1'
        }}>
          <div style={{
            width: '90px',
            height: '90px',
            background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '3rem',
            marginBottom: '16px',
            boxShadow: '0 10px 20px rgba(0,0,0,0.05)'
          }}>
            🌾
          </div>
          <h3 style={{ fontSize: '1.8rem', color: 'var(--text-primary)', marginBottom: '12px', fontWeight: '800' }}>No crops found in this area</h3>
          <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', maxWidth: '400px', lineHeight: '1.6', marginBottom: '24px' }}>
            We couldn't find any listings matching your exact filters. Try expanding your search area or clearing some filters!
          </p>
          <button
            className="btn btn-primary"
            onClick={() => { setSearchTerm(''); setCategoryFilter(''); setOrganicFilter(false); setSortBy('newest'); }}
          >
            Clear All Filters
          </button>
        </div>
      )}
    </div>
  );
}
