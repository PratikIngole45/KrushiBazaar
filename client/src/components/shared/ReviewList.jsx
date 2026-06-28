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
      {reviews.map((review) => (
        <div key={review._id} style={{ borderBottom: '1px solid var(--border-color)', padding: '16px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="avatar-placeholder" style={{ width: 24, height: 24, fontSize: '0.8rem' }}>
                {review.reviewerId?.fullName?.[0] || 'U'}
              </span>
              {review.reviewerId?.fullName || 'User'}
            </strong>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {new Date(review.createdAt).toLocaleDateString()}
            </span>
          </div>
          
          <div style={{ color: '#FFC107', marginBottom: '8px' }}>
            {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
          </div>
          
          {review.listingId && (
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
              Related to: <span style={{ fontWeight: 600 }}>{review.listingId.cropName}</span>
            </div>
          )}

          {review.comment && <p style={{ margin: 0 }}>{review.comment}</p>}
        </div>
      ))}
    </div>
  );
}
