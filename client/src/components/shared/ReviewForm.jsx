import { useState } from 'react';
import axios from 'axios';

export default function ReviewForm({ revieweeId, listingId, reviewerRole, onSuccess }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      setError('Please select a star rating');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/reviews`,
        { revieweeId, listingId, rating, comment, reviewerRole },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setRating(0);
      setComment('');
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ marginTop: 'var(--space-6)' }}>
      <h3>Leave a Review</h3>
      
      {error && <div className="alert alert-error">{error}</div>}
      
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', gap: '8px', fontSize: '2rem', cursor: 'pointer', marginBottom: 'var(--space-4)' }}>
          {[1, 2, 3, 4, 5].map((star) => (
            <span
              key={star}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              onClick={() => setRating(star)}
              style={{ color: (hoverRating || rating) >= star ? '#FFC107' : '#E0E0E0' }}
            >
              ★
            </span>
          ))}
        </div>

        <div className="form-group">
          <label className="form-label">Comment (Optional)</label>
          <textarea 
            className="form-input" 
            rows="3" 
            placeholder="Share your experience..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          ></textarea>
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Submitting...' : 'Submit Review'}
        </button>
      </form>
    </div>
  );
}
