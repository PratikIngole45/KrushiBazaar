import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';

export default function RateFarmerModal({ isOpen, listing, farmerName, onClose, onReviewSubmitted }) {
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, onClose]);

  if (!isOpen || !listing) return null;

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const starLabels = {
    1: 'Poor Quality / Unsatisfactory',
    2: 'Fair Quality',
    3: 'Good Quality & Honest Produce',
    4: 'Very Good Quality & Reliable',
    5: 'Excellent Grade & Outstanding Quality'
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating) {
      setError('Please select a star rating between 1 and 5');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const stored = JSON.parse(localStorage.getItem('krushibazaar_user'));
      const token = stored?.token;
      const userRole = stored?.role || 'buyer';

      const revieweeId = listing.userId?._id || listing.userId || listing.farmerId?.userId || listing.farmerId?._id;

      const payload = {
        revieweeId,
        listingId: listing._id,
        rating: Number(rating),
        comment: comment.trim(),
        reviewerRole: userRole === 'society' ? 'society' : 'buyer'
      };

      const { data } = await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/reviews`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (onReviewSubmitted) {
        onReviewSubmitted(data);
      }
      onClose();
    } catch (err) {
      console.error('Review submit error:', err);
      setError(err.response?.data?.message || err.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const modalElement = (
    <div 
      className="universal-modal-overlay" 
      onClick={onClose} 
      style={{ 
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999999,
        padding: '20px',
        boxSizing: 'border-box'
      }}
    >
      <div 
        className="universal-modal-content" 
        style={{ 
          background: '#ffffff',
          width: '100%',
          maxWidth: '520px', 
          maxHeight: '90vh', 
          overflowY: 'auto', 
          padding: '28px',
          borderRadius: '20px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(226, 232, 240, 0.8)',
          boxSizing: 'border-box',
          position: 'relative'
        }} 
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
          <div>
            <h3 style={{ margin: 0, color: '#0f172a', fontSize: '1.25rem' }}>⭐ Rate & Review Farmer</h3>
            <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.82rem' }}>
              Farmer: <strong>{farmerName || 'Verified Producer'}</strong>
            </p>
          </div>
          <button 
            type="button" 
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#94a3b8' }}
          >
            ×
          </button>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '0.85rem' }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Interactive Star Selection */}
          <div style={{ textAlign: 'center', padding: '14px 0', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
              CLICK TO RATE QUALITY & PERFORMANCE
            </span>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', fontSize: '2rem', cursor: 'pointer' }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  style={{
                    color: (hoverRating || rating) >= star ? '#f59e0b' : '#cbd5e1',
                    transition: 'transform 0.15s ease, color 0.15s ease',
                    transform: (hoverRating || rating) >= star ? 'scale(1.15)' : 'scale(1)'
                  }}
                >
                  ★
                </span>
              ))}
            </div>
            <div style={{ fontSize: '0.85rem', color: '#b45309', fontWeight: 700, marginTop: '8px' }}>
              {starLabels[hoverRating || rating]}
            </div>
          </div>

          {/* Review Comment */}
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>
              Share Your Feedback & Produce Remarks (Optional)
            </label>
            <textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="e.g. Excellent crop quality, genuine moisture content, well packed and honest communication."
              rows="3"
              maxLength="500"
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', resize: 'vertical' }}
            />
            <span style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'block', textAlign: 'right', marginTop: '2px' }}>
              {comment.length}/500 characters
            </span>
          </div>

          {/* Privacy Note */}
          <div style={{ background: '#f0fdf4', padding: '10px 12px', borderRadius: '8px', border: '1px solid #bbf7d0', fontSize: '0.78rem', color: '#166534', display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span>🔒</span>
            <span>Your rating contributes directly to the verified farmer's reputation on KrushiBazaar.</span>
          </div>

          {/* Submit Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
            <button 
              type="button" 
              className="btn btn-outline" 
              onClick={onClose} 
              disabled={submitting}
              style={{ padding: '8px 18px', borderRadius: '8px' }}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={submitting}
              style={{ padding: '8px 22px', borderRadius: '8px', background: '#f59e0b', borderColor: '#f59e0b', color: '#fff', fontWeight: 700 }}
            >
              {submitting ? 'Submitting...' : '⭐ Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalElement, document.body);
}
