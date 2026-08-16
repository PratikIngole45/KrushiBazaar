import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './AdminDashboard.css';

export default function AdminListings() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    const fetchListings = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/listings`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setListings(res.data);
      } catch (error) {
        console.error('Failed to fetch listings', error);
      } finally {
        setLoading(false);
      }
    };
    fetchListings();
  }, []);

  const handleUpdateStatus = async (listingId, newStatus) => {
    if (!window.confirm(`Are you sure you want to mark this listing as ${newStatus}?`)) return;
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const res = await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/listings/${listingId}/status`, 
      { status: newStatus },
      { headers: { Authorization: `Bearer ${token}` } });
      
      setListings(listings.map(l => l._id === listingId ? { ...l, status: res.data.status } : l));
    } catch (error) {
      console.error('Failed to update listing status', error);
      alert('Failed to update listing status');
    }
  };

  const filteredListings = listings.filter(l => {
    const matchesSearch = 
      (l.cropName || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
      (l.farmer?.name || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === '' || l.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) return <div className="spinner" style={{ margin: '40px auto' }}></div>;

  return (
    <div className="admin-dashboard animate-fade-in">
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <h1 className="page-title">🌾 Moderation Desk</h1>
        <p className="page-subtitle">Monitor and manage all crop listings on the platform.</p>
      </div>

      <div className="premium-table-card">
        <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-5)', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '250px', position: 'relative' }}>
            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }}>🔍</span>
            <input
              type="text"
              className="input-field"
              placeholder="Search by Crop or Farmer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%', padding: '12px 16px 12px 40px', borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'var(--gray-50)', fontSize: '0.95rem' }}
            />
          </div>
          <select 
            className="input-field" 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: '200px', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'var(--gray-50)', fontSize: '0.95rem', cursor: 'pointer' }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="listed">Listed</option>
            <option value="published">Published</option>
            <option value="suspended">Suspended</option>
            <option value="sold">Sold</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="premium-table">
            <thead>
              <tr>
                <th>Crop Info</th>
                <th>Farmer</th>
                <th>Quantity & Price</th>
                <th>Date Posted</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredListings.map(listing => (
                <tr key={listing._id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{listing.cropName}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{listing.cropCategory} • {listing.cropVariety}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{listing.farmer?.name || 'Unknown'}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>ID: {listing.farmer?.krushiId || 'N/A'}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--green-700)' }}>₹{listing.expectedPrice} / {listing.unit}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Qty: {listing.quantity} {listing.unit}</div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {new Date(listing.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    {listing.status === 'suspended' ? (
                      <span className="badge badge-red">Suspended</span>
                    ) : listing.status === 'rejected' ? (
                      <span className="badge badge-red">Rejected</span>
                    ) : (
                      <span className="badge badge-premium-green">{listing.status.toUpperCase()}</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {listing.status !== 'suspended' && listing.status !== 'rejected' && (
                        <button 
                          className="btn btn-sm" 
                          style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca' }}
                          onClick={() => handleUpdateStatus(listing._id, 'suspended')}
                        >
                          Suspend
                        </button>
                      )}
                      {(listing.status === 'suspended' || listing.status === 'rejected') && (
                        <button 
                          className="btn btn-sm btn-primary"
                          onClick={() => handleUpdateStatus(listing._id, 'active')}
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {filteredListings.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">🌾</div>
              <h3>No listings found</h3>
              <p>Try adjusting your search or filters.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
