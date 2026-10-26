import { useState, useEffect } from 'react';
import axios from 'axios';

export default function ReviewList({ userId }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReviews = async () => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/reviews/user/${userId}`);
      setReviews(data);
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [userId]);

  if (loading) return <div className="spinner"></div>;
  if (reviews.length === 0) return <p style={{ color: 'var(--text-secondary)' }}>No reviews yet.</p>;

  return (
    <div className="review-list">
      {reviews.map((review) => {
        const reviewerName = review.reviewerId?.companyName || review.reviewerId?.name || review.reviewerId?.fullName || (review.reviewerRole === 'society' ? 'Cooperative Society' : 'Verified Buyer');
        const roleLabel = (review.reviewerRole === 'society' || review.reviewerId?.role === 'society') 
          ? 'Cooperative Society' 
          : 'Verified Buyer';
        const roleBadgeBg = (review.reviewerRole === 'society' || review.reviewerId?.role === 'society') ? '#e0f2fe' : '#ecfdf5';
        const roleBadgeColor = (review.reviewerRole === 'society' || review.reviewerId?.role === 'society') ? '#0369a1' : '#065f46';
        const reviewerInitial = reviewerName.charAt(0).toUpperCase() || 'U';

        return (
          <div key={review._id} style={{ borderBottom: '1px solid var(--border-color)', padding: '14px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="avatar-placeholder" style={{ 
                  width: 30, 
                  height: 30, 
                  fontSize: '0.85rem', 
                  background: 'var(--primary)', 
                  color: '#fff',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700
                }}>
                  {reviewerInitial}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.95rem', color: '#1e293b' }}>{reviewerName}</strong>
                  <span style={{ fontSize: '0.72rem', background: roleBadgeBg, color: roleBadgeColor, padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>
                    {roleLabel}
                  </span>
                </div>
              </div>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            </div>
            
            <div style={{ color: '#f59e0b', fontSize: '0.95rem', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>
              <span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>({review.rating}/5)</span>
            </div>
            
            {review.listingId && (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Related Produce: <span style={{ fontWeight: 600, color: '#334155' }}>{review.listingId.cropName} {review.listingId.cropVariety ? `(${review.listingId.cropVariety})` : ''}</span>
              </div>
            )}

            {review.comment ? (
              <p style={{ margin: '6px 0 0 0', fontSize: '0.88rem', color: '#334155', lineHeight: 1.5, background: '#f8fafc', padding: '8px 12px', borderRadius: '6px' }}>
                "{review.comment}"
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
