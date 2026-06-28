import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';

export default function MyOffers() {
  const { user } = useAuth();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchOffers();
  }, []);

  const fetchOffers = async () => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/offers/buyer`, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setOffers(data);
    } catch (err) {
      setError('Failed to load offers');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div style={{ padding: '20px' }}>Loading offers...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div className="offers-page animate-fade-in" style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
      <h1 style={{ marginBottom: '24px' }}>My Sent Offers</h1>

      {offers.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📝</div>
          <h3>No offers sent yet</h3>
          <p style={{ color: '#666', marginBottom: '20px' }}>Browse the marketplace and make an offer to a farmer.</p>
          <Link to="/buyer/marketplace" className="btn btn-primary">Go to Marketplace</Link>
        </div>
      ) : (
        <div className="offers-list" style={{ display: 'grid', gap: '16px' }}>
          {offers.map(offer => (
            <div key={offer._id} className="card premium-card" style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              padding: '24px',
              border: '1px solid rgba(230,230,235,0.8)',
              borderRadius: '1.2rem',
              boxShadow: '0 8px 24px rgba(0,0,0,0.03)',
              transition: 'transform 0.2s ease, box-shadow 0.2s ease'
            }}>
              <div className="offer-info" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <h3 style={{ margin: '0', fontSize: '1.4rem', fontWeight: '800', color: 'var(--text-primary)' }}>
                  {offer.listingId?.cropName}
                </h3>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '4px 8px', borderRadius: '6px', color: 'var(--accent)', fontSize: '0.85rem', fontWeight: '700' }}>Farmer</span>
                    <span style={{ fontWeight: '500' }}>{offer.farmerId?.fullName}</span>
                  </span>
                  <span style={{ color: 'var(--border-color)' }}>|</span>
                  <span>📦 {offer.quantity} {offer.listingId?.unit}</span>
                  <span style={{ color: 'var(--border-color)' }}>|</span>
                  <span>🕒 {new Date(offer.createdAt).toLocaleDateString('en-IN')}</span>
                </div>
                
                <div style={{ 
                  marginTop: '12px', 
                  background: 'rgba(34, 197, 94, 0.05)', 
                  padding: '12px 20px', 
                  borderRadius: '12px', 
                  border: '1px dashed rgba(34, 197, 94, 0.3)',
                  display: 'inline-block',
                  alignSelf: 'flex-start'
                }}>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--green-800)' }}>
                    <strong>Your Offer:</strong> <span style={{ fontSize: '1.3rem', fontWeight: '800', marginLeft: '6px', color: 'var(--green-700)' }}>₹{offer.offeredPrice}</span><span style={{ opacity: 0.8 }}> / {offer.listingId?.unit}</span>
                  </p>
                </div>
              </div>

              <div className="offer-actions" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '16px', minWidth: '150px' }}>
                <span className={`badge ${
                    offer.status === 'pending' ? 'badge-amber' : 
                    offer.status === 'accepted' ? 'badge-green' : 'badge-gray'
                  }`} style={{ padding: '8px 16px', fontSize: '0.85rem', letterSpacing: '0.5px' }}>
                    {offer.status.toUpperCase()}
                </span>
                
                {offer.status === 'accepted' && (
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '10px' }}>
                    <p style={{ fontSize: '0.9rem', color: 'var(--green-700)', fontWeight: '700', margin: 0, background: 'rgba(34, 197, 94, 0.1)', padding: '4px 12px', borderRadius: '50px' }}>
                      Deal Locked! 🎉
                    </p>
                    <Link to="/buyer/transactions" className="btn btn-primary" style={{ padding: '8px 24px', borderRadius: '50px', boxShadow: '0 4px 10px rgba(34, 197, 94, 0.2)' }}>
                      View Transaction
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
