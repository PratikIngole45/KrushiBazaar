import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import './Traceability.css';

export default function Traceability() {
  const { id } = useParams();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchListing = async () => {
      try {
        const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/${id}`);
        setListing(data);
      } catch (error) {
        console.error("Failed to fetch traceability data:", error);
        setError("Could not find traceability record for this ID.");
      } finally {
        setLoading(false);
      }
    };
    fetchListing();
  }, [id]);

  if (loading) {
    return (
      <div className="trace-loading">
        <div className="spinner"></div>
        <p>Verifying Blockchain-backed Record...</p>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="trace-error">
        <div className="empty-icon">⚠️</div>
        <h2>Record Not Found</h2>
        <p>The batch ID or QR code you scanned is invalid.</p>
        <Link to="/" className="btn btn-primary">Return Home</Link>
      </div>
    );
  }

  return (
    <div className="trace-container animate-fade-in">
      <div className="trace-header">
        <div className="trace-badge">Verified Traceability Record</div>
        <h1>{listing.cropName}</h1>
        <p className="trace-subtitle">Batch ID: {listing.packagingDetails?.packageId || 'Pending'}</p>
      </div>

      <div className="trace-content">
        <div className="trace-summary card-glass">
          <div className="summary-item">
            <span className="summary-label">Grade</span>
            <span className="summary-value highlight">{listing.qualityGrade || 'Pending'}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Quantity</span>
            <span className="summary-value">{listing.quantity} {listing.unit}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Organic</span>
            <span className="summary-value">{listing.isOrganic ? '✅ Yes' : '❌ No'}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Status</span>
            <span className="summary-value capitalize">{listing.status.replace(/_/g, ' ')}</span>
          </div>
        </div>

        <div className="trace-timeline-container">
          <h3 className="timeline-title">Supply Chain Journey</h3>
          
          <div className="trace-timeline">
            {/* Step 1: Farm Origin */}
            <div className="timeline-step completed">
              <div className="step-icon">👨‍🌾</div>
              <div className="step-content card-glass">
                <h4>1. Farm Origin</h4>
                <div className="step-details">
                  <p><strong>Farmer:</strong> {listing.farmerId?.fullName || 'Verified Farmer'}</p>
                  <p><strong>Location:</strong> {listing.pickupLocation?.village || listing.pickupLocation?.taluka}, {listing.pickupLocation?.district}</p>
                  <p><strong>Listed On:</strong> {new Date(listing.createdAt).toLocaleDateString('en-IN')}</p>
                </div>
                <div className="step-status">Origin Verified</div>
              </div>
            </div>

            {/* Step 2: Quality Inspection */}
            <div className={`timeline-step ${listing.inspectionDetails ? 'completed' : 'pending'}`}>
              <div className="step-icon">🔬</div>
              <div className="step-content card-glass">
                <h4>2. Quality Inspection & Grading</h4>
                {listing.inspectionDetails ? (
                  <>
                    <div className="step-details">
                      <p><strong>Inspected By:</strong> {listing.societyId?.name || 'Partner Society'}</p>
                      <p><strong>Damage/Impurities:</strong> {listing.inspectionDetails.damage || 0}% / {listing.inspectionDetails.impurities || 0}%</p>
                      <p><strong>Final Grade:</strong> <span className="grade-badge">{listing.qualityGrade}</span></p>
                    </div>
                    <div className="step-status">Quality Assured</div>
                  </>
                ) : (
                  <p className="step-pending">Awaiting inspection at society level.</p>
                )}
              </div>
            </div>

            {/* Step 3: Society Procurement & Pricing */}
            <div className={`timeline-step ${['farmer_accepted_price', 'published', 'sold', 'delivered'].includes(listing.status) ? 'completed' : 'pending'}`}>
              <div className="step-icon">🤝</div>
              <div className="step-content card-glass">
                <h4>3. Society Procurement & Agreement</h4>
                {['farmer_accepted_price', 'published', 'sold', 'delivered'].includes(listing.status) ? (
                  <>
                    <div className="step-details">
                      <p><strong>Procured By:</strong> {listing.societyId?.companyName || listing.societyId?.name || 'Cooperative Society'}</p>
                      <p><strong>Certified Quality:</strong> Grade {listing.qualityGrade || 'A'}</p>
                      {listing.packagingDetails?.batchNumber && (
                        <p><strong>Batch Number:</strong> {listing.packagingDetails.batchNumber}</p>
                      )}
                    </div>
                    <div className="step-status">Procurement Finalized</div>
                  </>
                ) : (
                  <p className="step-pending">Procurement agreement in progress with society.</p>
                )}
              </div>
            </div>

            {/* Step 4: Marketplace Live or Sold */}
            <div className={`timeline-step ${['published', 'sold', 'delivered'].includes(listing.status) ? 'completed' : 'pending'}`}>
              <div className="step-icon">🌐</div>
              <div className="step-content card-glass">
                <h4>4. Market Availability</h4>
                {['published', 'sold', 'delivered'].includes(listing.status) ? (
                  <>
                    <div className="step-details">
                      <p><strong>Status:</strong> {listing.status === 'published' ? 'Available for Purchase' : 'Sold to Buyer'}</p>
                    </div>
                    <div className="step-status">{listing.status === 'published' ? 'Live on Marketplace' : 'Transaction Completed'}</div>
                  </>
                ) : (
                  <p className="step-pending">Awaiting publication to the KrushiBazaar marketplace.</p>
                )}
              </div>
            </div>
            
          </div>
        </div>
      </div>
      
      <div className="trace-footer no-print">
        <button className="btn btn-primary" onClick={() => window.print()}>🖨️ Print Certificate</button>
        {listing.status === 'published' && (
          <Link to={`/buyer/crop/${listing._id}`} className="btn btn-accent" style={{ marginLeft: '10px' }}>🛒 View on Marketplace</Link>
        )}
      </div>
    </div>
  );
}
