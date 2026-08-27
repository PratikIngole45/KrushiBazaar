import { useState, useEffect } from 'react';
import axios from 'axios';
import { getStates, getDistricts, getTalukas, getMarkets } from '../../data/indianLocations';
import { cropCategories } from '../../data/mockData';
import { useAuth } from '../../context/AuthContext';
import './MarketPrices.css';

export default function MarketPrices() {
  const { user } = useAuth();

  const [filters, setFilters] = useState({
    state: user?.state || '',
    district: '',
    taluka: '',
    market: '',
    category: '',
    search: '',
    date: '',
  });

  // Autofill if user loads slightly after mount
  useEffect(() => {
    if (user?.state && !filters.state) {
      setFilters(prev => ({ ...prev, state: user.state }));
    }
  }, [user]);

  const [marketPrices, setMarketPrices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const states = getStates();
  const districts = getDistricts(filters.state);
  const talukas = getTalukas(filters.state, filters.district);
  const markets = getMarkets(filters.state, filters.district);

  const fetchPrices = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.state) params.append('state', filters.state);
      if (filters.district) params.append('district', filters.district);
      if (filters.search) params.append('search', filters.search);
      if (filters.date) {
        // Format the date to dd/mm/yyyy for Agmarknet API
        const [year, month, day] = filters.date.split('-');
        params.append('date', `${day}/${month}/${year}`);
      }
      // Currently API doesn't support market or category filtering directly but we could filter it locally or update backend

      const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/market-prices?${params.toString()}`);
      setMarketPrices(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch market prices');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Only fetch automatically if they haven't typed a search, otherwise fetch on search clear or enter
    const timeoutId = setTimeout(() => {
      fetchPrices();
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [filters.state, filters.district, filters.market, filters.category, filters.search, filters.date]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    const updates = { [name]: value };
    if (name === 'state') { updates.district = ''; updates.taluka = ''; updates.market = ''; }
    if (name === 'district') { updates.taluka = ''; updates.market = ''; }
    setFilters(prev => ({ ...prev, ...updates }));
  };

  const resetFilters = () => {
    setFilters({ state: '', district: '', taluka: '', market: '', category: '', search: '', date: '' });
  };

  // Helper to normalize strings for robust comparison (handles Chhatrapati vs Chattrapati)
  const normalize = (str) => {
    let s = (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (s.includes('chhatrapati') || s.includes('chattrapati')) return 'chhatrapatisambhajinagar';
    return s;
  };

  // Local filtering for district, category and market to strictly enforce user selection
  const filteredPrices = marketPrices.filter(price => {
    if (filters.district && normalize(price.district) !== normalize(filters.district)) return false;
    if (filters.market && normalize(price.marketName) !== normalize(filters.market)) return false;
    if (filters.category && price.cropCategory !== filters.category) return false;
    return true;
  });

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="market-prices-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">📊 APMC Market Prices</h1>
          <p className="page-subtitle">Real-time crop prices from Krushi Utpanna Bazar Samitis across India</p>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-card card">
        <div className="filters-top-row" style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center', marginBottom: 'var(--space-4)', flexWrap: 'wrap' }}>
          <div className="search-wrapper" style={{ flex: '1', minWidth: '250px', maxWidth: '400px' }}>
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="search-input"
              placeholder="Search crop name, market..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            />
          </div>
          <div className="date-wrapper" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>📅 Date:</span>
            <input 
              type="date" 
              className="form-select" 
              value={filters.date} 
              onChange={(e) => setFilters(prev => ({ ...prev, date: e.target.value }))}
              style={{ width: 'auto', padding: '6px 12px' }}
              max={new Date().toISOString().split('T')[0]} // Max date is today
            />
          </div>
          {activeFilterCount > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={resetFilters}>
              ✕ Clear Filters ({activeFilterCount})
            </button>
          )}
        </div>

        <div className="filters-grid">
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
          <div className="filter-item">
            <label className="filter-label">Market</label>
            <select name="market" className="form-select" value={filters.market} onChange={handleFilterChange} disabled={!filters.district}>
              <option value="">All Markets</option>
              {markets.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="filter-item">
            <label className="filter-label">Crop Category</label>
            <select name="category" className="form-select" value={filters.category} onChange={handleFilterChange}>
              <option value="">All Categories</option>
              {cropCategories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Results count */}
      <div className="results-bar">
        <span className="results-count">
          Showing <strong>{filteredPrices.length}</strong> of {marketPrices.length} prices
        </span>
        <span className="results-date">📅 Updated: {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
      </div>

      {/* Price Table */}
      {filteredPrices.length > 0 ? (
        <div className="table-wrapper">
          <table className="table market-table">
            <thead>
              <tr>
                <th>Crop</th>
                <th>Market</th>
                <th>Location</th>
                <th style={{ textAlign: 'right' }}>Min (₹/Q)</th>
                <th style={{ textAlign: 'right' }}>Max (₹/Q)</th>
                <th style={{ textAlign: 'right' }}>Avg (₹/Q)</th>
                <th style={{ textAlign: 'right' }}>Change</th>
                <th>Trend</th>
              </tr>
            </thead>
            <tbody>
              {filteredPrices.map((price) => (
                <tr key={price._id}>
                  <td>
                    <span className="crop-name-cell">
                      <span className="crop-category-icon">{cropCategories.find(c => c.name === price.cropCategory)?.icon || '🌱'}</span>
                      <strong>{price.cropName}</strong>
                    </span>
                  </td>
                  <td><span className="market-name-cell">{price.marketName}</span></td>
                  <td className="text-secondary">{price.district}, {price.state}</td>
                  <td style={{ textAlign: 'right' }} className="price-cell">₹{price.minPrice.toLocaleString('en-IN')}</td>
                  <td style={{ textAlign: 'right' }} className="price-cell">₹{price.maxPrice.toLocaleString('en-IN')}</td>
                  <td style={{ textAlign: 'right' }}>
                    <span className="price-avg-cell">₹{price.avgPrice.toLocaleString('en-IN')}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <span className={`price-change ${price.trend}`}>
                      {price.priceChange >= 0 ? '+' : ''}₹{price.priceChange}
                      <small> ({price.priceChangePercent >= 0 ? '+' : ''}{price.priceChangePercent}%)</small>
                    </span>
                  </td>
                  <td>
                    <span className={`trend-badge ${price.trend}`}>
                      {price.trend === 'up' ? '📈 Up' : price.trend === 'down' ? '📉 Down' : '➡️ Stable'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state card">
          <div className="empty-icon">🏢</div>
          <h3>{marketPrices.length === 0 ? "No Government Data Available" : "Market Not Reporting Today"}</h3>
          <p>
            {marketPrices.length === 0
              ? "The Agmarknet API hasn't received any commodity price updates for this region today. APMC markets typically upload their data in the late afternoon."
              : "The specific market or category you selected hasn't reported any prices to the government portal today."}
          </p>
          <button className="btn btn-outline btn-sm mt-3" onClick={resetFilters}>Reset All Filters</button>
        </div>
      )}

      {/* Price Cards (alternative mobile view) */}
      <div className="price-cards-mobile">
        {filteredPrices.map((price) => (
          <div key={price._id} className="price-card-mobile card">
            <div className="pcm-header">
              <span className="pcm-crop">
                {cropCategories.find(c => c.name === price.cropCategory)?.icon || '🌱'} {price.cropName}
              </span>
              <span className={`trend-badge ${price.trend}`}>
                {price.trend === 'up' ? '📈' : price.trend === 'down' ? '📉' : '➡️'}
                {price.priceChange >= 0 ? '+' : ''}{price.priceChangePercent}%
              </span>
            </div>
            <div className="pcm-variety">{price.marketName}</div>
            <div className="pcm-prices">
              <div className="pcm-price-item">
                <span className="pcm-price-label">Min</span>
                <span className="pcm-price-value">₹{price.minPrice.toLocaleString('en-IN')}</span>
              </div>
              <div className="pcm-price-item">
                <span className="pcm-price-label">Avg</span>
                <span className="pcm-price-value pcm-avg">₹{price.avgPrice.toLocaleString('en-IN')}</span>
              </div>
              <div className="pcm-price-item">
                <span className="pcm-price-label">Max</span>
                <span className="pcm-price-value">₹{price.maxPrice.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <div className="pcm-footer">
              <span>📍 {price.district}, {price.state}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
