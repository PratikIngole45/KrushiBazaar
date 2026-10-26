import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import './FarmerStatDetailModal.css';

export default function FarmerStatDetailModal({ isOpen, type, data, summary, onClose }) {
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' or 'items'

  // Prevent background scrolling when modal is open
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  // Close modal on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Format currency in Indian numbering system
  const formatINR = (val) => {
    return '₹' + (val || 0).toLocaleString('en-IN');
  };

  // Format date helper
  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  // Crop Icon helper
  const getCropEmoji = (name = '') => {
    const n = name.toLowerCase();
    if (n.includes('mango') || n.includes('apple') || n.includes('fruit')) return '🥭';
    if (n.includes('cotton')) return '☁️';
    if (n.includes('wheat') || n.includes('grain')) return '🌾';
    if (n.includes('soybean') || n.includes('soya')) return '🌱';
    if (n.includes('chilli') || n.includes('pepper') || n.includes('spice')) return '🌶️';
    if (n.includes('onion') || n.includes('potato') || n.includes('vegetable')) return '🧅';
    if (n.includes('groundnut') || n.includes('peanut')) return '🥜';
    if (n.includes('rose') || n.includes('flower')) return '🌹';
    if (n.includes('tur') || n.includes('pea') || n.includes('dal')) return '🥣';
    return '📦';
  };

  // Grade badge helper
  const renderGradeBadge = (grade) => {
    if (!grade) return null;
    const g = grade.toUpperCase();
    if (g === 'PREMIUM') return <span className="stat-badge badge-grade-premium">👑 Premium</span>;
    if (g === 'A') return <span className="stat-badge badge-grade-a">⭐ Grade A</span>;
    if (g === 'B') return <span className="stat-badge badge-grade-b">✨ Grade B</span>;
    return <span className="stat-badge badge-grade-c">{grade}</span>;
  };

  // ==========================================
  // VIEW RENDERERS FOR EACH OF THE 7 STAT CARDS
  // ==========================================

  // 1. TOTAL TYPES OF CROPS SOLD
  const renderTotalCropsSold = () => {
    const soldData = data?.soldCrops;
    const grouped = soldData?.groupedByCrop || [];
    const allItems = soldData?.allSoldListings || [];
    const totalRevenue = soldData?.totalRevenue || summary?.totalRevenue || 0;
    const totalSold = soldData?.totalSold || summary?.soldListings || 0;
    const distinctTypes = soldData?.distinctTypesSold || grouped.length || summary?.distinctCropsSold || 0;

    return (
      <>
        {/* Metric summary strip */}
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Total Revenue Earned</span>
            <span className="summary-strip-val">{formatINR(totalRevenue)}</span>
            <span className="summary-strip-sub">from all sold harvests</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Total Types of Crops Sold</span>
            <span className="summary-strip-val">{distinctTypes} Crop Types</span>
            <span className="summary-strip-sub">{totalSold} total batches sold</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Average Sale Value</span>
            <span className="summary-strip-val">{formatINR(soldData?.averageSale || (totalSold > 0 ? Math.round(totalRevenue / totalSold) : 0))}</span>
            <span className="summary-strip-sub">per transaction</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Top Earning Crop</span>
            <span className="summary-strip-val">{grouped[0]?.cropName || 'N/A'}</span>
            <span className="summary-strip-sub">{grouped[0] ? formatINR(grouped[0].totalIncome) : '₹0'}</span>
          </div>
        </div>

        {/* View Switcher: Grouped Summary vs Individual Transactions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>
            {activeTab === 'summary' ? '🌾 Sold Crops & Total Income Breakdown' : '📋 All Completed Transactions'}
          </h3>
          <div className="stat-view-tabs">
            <button 
              className={`stat-tab-btn ${activeTab === 'summary' ? 'active' : ''}`}
              onClick={() => setActiveTab('summary')}
            >
              Crops Summary
            </button>
            <button 
              className={`stat-tab-btn ${activeTab === 'items' ? 'active' : ''}`}
              onClick={() => setActiveTab('items')}
            >
              All Transactions ({allItems.length})
            </button>
          </div>
        </div>

        {activeTab === 'summary' ? (
          grouped.length === 0 ? (
            <div className="stat-empty-box">
              <div className="stat-empty-icon">📦</div>
              <h3>No Crops Sold Yet</h3>
              <p>Once your listed crops are inspected and purchased by Cooperative Societies or Buyers, their sales breakdown and revenue will appear here.</p>
            </div>
          ) : (
            <div className="crops-grouped-grid">
              {grouped.map((crop, idx) => (
                <div key={idx} className="crop-group-card">
                  <div className="cgc-top">
                    <div className="cgc-name">
                      <span>{getCropEmoji(crop.cropName)}</span>
                      <span>{crop.cropName}</span>
                    </div>
                    <span className="cgc-category">{crop.cropCategory}</span>
                  </div>

                  <div className="cgc-income-box">
                    <span className="cgc-income-lbl">Total Income Earned</span>
                    <span className="cgc-income-val">{formatINR(crop.totalIncome)}</span>
                  </div>

                  <div className="cgc-details-row">
                    <span>Total Quantity Sold</span>
                    <strong>{crop.totalQuantity} {crop.unit}</strong>
                  </div>
                  <div className="cgc-details-row">
                    <span>Average Rate</span>
                    <strong>{formatINR(crop.totalQuantity > 0 ? Math.round(crop.totalIncome / crop.totalQuantity) : 0)} / {crop.unit}</strong>
                  </div>
                  <div className="cgc-details-row">
                    <span>Total Batches</span>
                    <strong>{crop.salesCount} {crop.salesCount === 1 ? 'sale' : 'sales'}</strong>
                  </div>
                  {crop.grades && crop.grades.length > 0 && (
                    <div className="cgc-details-row" style={{ alignItems: 'center' }}>
                      <span>Quality Grades</span>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {crop.grades.map((g, gIdx) => (
                          <span key={gIdx}>{renderGradeBadge(g)}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        ) : (
          /* Individual transactions list */
          <div className="stat-items-list">
            {allItems.map((item, idx) => (
              <div key={idx} className="stat-item-row">
                <div className="stat-item-left">
                  <div className="stat-crop-avatar">
                    {item.images && item.images.length > 0 ? (
                      <img src={item.images[0]} alt={item.cropName} />
                    ) : (
                      getCropEmoji(item.cropName)
                    )}
                  </div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{item.cropName}</span>
                      {item.cropVariety && <span style={{ fontSize: '0.8rem', color: '#64748b' }}>({item.cropVariety})</span>}
                      {renderGradeBadge(item.qualityGrade)}
                      <span className="stat-badge badge-status-sold">✓ Sold</span>
                    </div>
                    <div className="stat-item-meta">
                      <span>📅 Sold on {formatDate(item.soldDate)}</span>
                      <span>⚖️ {item.quantity} {item.unit}</span>
                      {item.society && <span>🏛️ {item.society.name} ({item.society.district})</span>}
                    </div>
                  </div>
                </div>
                <div className="stat-item-right">
                  <span className="stat-item-price">{formatINR(item.soldPrice)}</span>
                  <span className="stat-item-unit-rate">Rate: {formatINR(Math.round(item.soldPrice / (item.quantity || 1)))}/{item.unit}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  // 2. ACTIVE LISTINGS
  const renderActiveListings = () => {
    const activeData = data?.activeListings;
    const items = activeData?.items || [];
    const count = items.length || activeData?.count || summary?.activeListings || 0;
    const totalEst = activeData?.totalEstimatedValue || items.reduce((sum, item) => sum + ((item.expectedPrice || 0) * (item.quantity || 1)), 0);

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Active Listings</span>
            <span className="summary-strip-val">{count} Crops</span>
            <span className="summary-strip-sub">currently listed on platform</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Potential Market Value</span>
            <span className="summary-strip-val">{formatINR(totalEst)}</span>
            <span className="summary-strip-sub">estimated gross return</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Total Inquiries</span>
            <span className="summary-strip-val">{items.reduce((acc, curr) => acc + (curr.offerCount || 0), 0)} Offers</span>
            <span className="summary-strip-sub">from societies & buyers</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>🌾 Your Live Farm Listings</h3>
          <Link to="/farmer/create-listing" className="btn btn-sm btn-primary" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
            ➕ Add Crop
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="stat-empty-box">
            <div className="stat-empty-icon">🌾</div>
            <h3>No Active Listings Right Now</h3>
            <p>You don't have any active crops on the marketplace. Create a listing to start receiving procurement offers from nearby cooperative societies!</p>
            <Link to="/farmer/create-listing" className="btn btn-primary" style={{ marginTop: '0.5rem' }}>
              Add Crop
            </Link>
          </div>
        ) : (
          <div className="stat-items-list">
            {items.map((listing, idx) => (
              <div key={idx} className="stat-item-row">
                <div className="stat-item-left">
                  <div className="stat-crop-avatar">
                    {listing.images && listing.images.length > 0 ? (
                      <img src={listing.images[0]} alt={listing.cropName} />
                    ) : (
                      getCropEmoji(listing.cropName)
                    )}
                  </div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{listing.cropName}</span>
                      <span className="cgc-category">{listing.cropCategory}</span>
                      <span className="stat-badge badge-status-active">
                        ● {listing.status.replace(/_/g, ' ')}
                      </span>
                      {listing.qualityGrade && renderGradeBadge(listing.qualityGrade)}
                    </div>
                    <div className="stat-item-meta">
                      <span>⚖️ {listing.quantity} {listing.unit}</span>
                      <span>📅 Listed on {formatDate(listing.createdAt)}</span>
                      <span>📍 {listing.pickupLocation?.district || 'Local'}, {listing.pickupLocation?.state || ''}</span>
                      <span>👁️ {listing.viewCount || 0} views</span>
                      <span>💬 {listing.offerCount || 0} offers</span>
                    </div>
                  </div>
                </div>
                <div className="stat-item-right">
                  <span className="stat-item-price">{formatINR((listing.expectedPrice || 0) * (listing.quantity || 1))}</span>
                  <span className="stat-item-unit-rate">Expected: {formatINR(listing.expectedPrice)}/{listing.unit}</span>
                  {listing.minimumPrice && (
                    <span style={{ fontSize: '0.725rem', color: '#16a34a' }}>MSP Protected: {formatINR(listing.minimumPrice)}/{listing.unit}</span>
                  )}
                  <Link to="/farmer/my-listings" onClick={onClose} className="btn btn-sm btn-ghost" style={{ padding: '2px 8px', fontSize: '0.75rem', marginTop: '4px', color: '#16a34a' }}>
                    Manage Listing &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  // 3. PENDING OFFERS
  const renderPendingOffers = () => {
    const offersData = data?.pendingOffers;
    const societyOffers = offersData?.societyOffers || [];
    const buyerOffers = offersData?.buyerOffers || [];
    const totalOffers = (societyOffers.length + buyerOffers.length) || summary?.pendingOffers || 0;

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Total Pending Offers</span>
            <span className="summary-strip-val">{totalOffers} Pending</span>
            <span className="summary-strip-sub">awaiting your decision</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Society Price Quotes</span>
            <span className="summary-strip-val">{societyOffers.length} Offers</span>
            <span className="summary-strip-sub">with quality inspection</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Direct Buyer Bids</span>
            <span className="summary-strip-val">{buyerOffers.length} Bids</span>
            <span className="summary-strip-sub">wholesale marketplace</span>
          </div>
        </div>

        {totalOffers === 0 ? (
          <div className="stat-empty-box">
            <div className="stat-empty-icon">💰</div>
            <h3>No Pending Offers Right Now</h3>
            <p>You have responded to all procurement offers! When cooperative societies or bulk buyers submit new bids on your crops, you will be notified here.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {societyOffers.length > 0 && (
              <div>
                <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '1.05rem', color: '#1e293b' }}>
                  🏛️ Cooperative Society Procurement Offers
                </h3>
                <div className="stat-items-list">
                  {societyOffers.map((item, idx) => (
                    <div key={idx} className="stat-item-row" style={{ borderLeft: '4px solid #f59e0b' }}>
                      <div className="stat-item-left">
                        <div className="stat-crop-avatar">{getCropEmoji(item.cropName)}</div>
                        <div className="stat-item-info">
                          <div className="stat-item-heading">
                            <span className="stat-item-title">{item.cropName}</span>
                            <span className="stat-badge badge-status-pending">⏳ Final Price Offered</span>
                            {item.qualityGrade && renderGradeBadge(item.qualityGrade)}
                          </div>
                          <div className="stat-item-meta">
                            <span>⚖️ {item.quantity} {item.unit}</span>
                            <span>🏛️ {item.societyId?.companyName || item.societyId?.name || 'Local Society'} ({item.societyId?.district})</span>
                            {item.priceBreakdown?.gradePremium && <span>✨ {item.priceBreakdown.gradePremium}</span>}
                          </div>
                          {item.priceBreakdown?.justificationText && (
                            <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#475569', background: '#f8fafc', padding: '4px 8px', borderRadius: '4px' }}>
                              💬 {item.priceBreakdown.justificationText}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="stat-item-right">
                        <span className="stat-item-price">{formatINR(item.priceBreakdown?.finalSuggestedPrice || item.expectedPrice)}/{item.unit}</span>
                        <span className="stat-item-unit-rate">Expected: {formatINR(item.expectedPrice)}/{item.unit}</span>
                        <Link to="/farmer/my-listings?tab=offers" onClick={onClose} className="btn btn-sm btn-primary" style={{ padding: '4px 10px', fontSize: '0.8rem', marginTop: '6px' }}>
                          Review & Accept &rarr;
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {buyerOffers.length > 0 && (
              <div>
                <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '1.05rem', color: '#1e293b' }}>
                  🤝 Direct Buyer Offers
                </h3>
                <div className="stat-items-list">
                  {buyerOffers.map((offer, idx) => (
                    <div key={idx} className="stat-item-row">
                      <div className="stat-item-left">
                        <div className="stat-crop-avatar">{getCropEmoji(offer.listingId?.cropName)}</div>
                        <div className="stat-item-info">
                          <div className="stat-item-heading">
                            <span className="stat-item-title">{offer.listingId?.cropName || 'Crop'}</span>
                            <span className="stat-badge badge-status-pending">Direct Buyer Bid</span>
                          </div>
                          <div className="stat-item-meta">
                            <span>👤 {offer.buyerId?.fullName || 'Buyer'}</span>
                            <span>⚖️ {offer.quantity} {offer.listingId?.unit || 'Quintal'}</span>
                            {offer.message && <span>💬 "{offer.message}"</span>}
                          </div>
                        </div>
                      </div>
                      <div className="stat-item-right">
                        <span className="stat-item-price">{formatINR(offer.offeredPrice)}/{offer.listingId?.unit || 'Quintal'}</span>
                        <Link to="/farmer/offers" onClick={onClose} className="btn btn-sm btn-outline" style={{ padding: '4px 10px', fontSize: '0.8rem', marginTop: '6px' }}>
                          View Details
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </>
    );
  };

  // 4. THIS MONTH SALES
  const renderMonthSales = () => {
    const monthData = data?.monthSales;
    const items = monthData?.items || [];
    const amount = monthData?.amount || summary?.monthSales || 0;
    const monthName = monthData?.monthName || 'Current Month';

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Sales This Month</span>
            <span className="summary-strip-val">{formatINR(amount)}</span>
            <span className="summary-strip-sub">{monthName}</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Transactions Completed</span>
            <span className="summary-strip-val">{items.length} Sales</span>
            <span className="summary-strip-sub">delivered & settled</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Total Lifetime Share</span>
            <span className="summary-strip-val">
              {summary?.totalRevenue > 0 ? Math.round((amount / summary.totalRevenue) * 100) : 0}%
            </span>
            <span className="summary-strip-sub">of total farm income</span>
          </div>
        </div>

        <h3 style={{ margin: '0.5rem 0 0 0', fontSize: '1.05rem', color: '#1e293b' }}>
          📅 Crops Sold in {monthName}
        </h3>

        {items.length === 0 ? (
          <div className="stat-empty-box">
            <div className="stat-empty-icon">💳</div>
            <h3>No Sales Completed Yet This Month</h3>
            <p>You haven't finalized any sales yet in {monthName}. Accept pending society offers or check active market prices to list crops!</p>
          </div>
        ) : (
          <div className="stat-items-list">
            {items.map((item, idx) => (
              <div key={idx} className="stat-item-row">
                <div className="stat-item-left">
                  <div className="stat-crop-avatar">{getCropEmoji(item.cropName)}</div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{item.cropName}</span>
                      <span className="cgc-category">{item.cropCategory}</span>
                      {renderGradeBadge(item.qualityGrade)}
                      <span className="stat-badge badge-status-sold">✓ Paid & Settled</span>
                    </div>
                    <div className="stat-item-meta">
                      <span>📅 {formatDate(item.soldDate)}</span>
                      <span>⚖️ {item.quantity} {item.unit}</span>
                      {item.society && <span>🏛️ {item.society.name} ({item.society.district})</span>}
                    </div>
                  </div>
                </div>
                <div className="stat-item-right">
                  <span className="stat-item-price">{formatINR(item.soldPrice)}</span>
                  <span className="stat-item-unit-rate">Rate: {formatINR(Math.round(item.soldPrice / (item.quantity || 1)))}/{item.unit}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  // 5. AVERAGE RATING
  const renderAverageRating = () => {
    const ratingsData = data?.ratings;
    const avg = ratingsData?.average || summary?.avgRating || '0.0';
    const totalCount = ratingsData?.totalCount || 0;
    const dist = ratingsData?.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    const reviews = ratingsData?.reviews || [];

    return (
      <>
        <div className="rating-breakdown-card">
          <div className="rating-big-score">
            <span className="rating-big-number">{avg}</span>
            <div className="rating-stars-row">
              {'★'.repeat(Math.round(parseFloat(avg) || 0))}
              {'☆'.repeat(5 - Math.round(parseFloat(avg) || 0))}
            </div>
            <span className="rating-total-lbl">Based on {totalCount} verified reviews</span>
          </div>

          <div className="rating-bars-container">
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = dist[stars] || 0;
              const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
              return (
                <div key={stars} className="rating-bar-row">
                  <span className="rating-star-lbl">{stars} Star</span>
                  <div className="rating-bar-track">
                    <div className="rating-bar-fill" style={{ width: `${pct}%` }}></div>
                  </div>
                  <span className="rating-count-lbl">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quality parameters */}
        <div className="stat-summary-strip">
          <div className="summary-strip-card">
            <span className="summary-strip-label">Crop Quality & Purity</span>
            <span className="summary-strip-val" style={{ color: '#16a34a' }}>98%</span>
            <span className="summary-strip-sub">Pass rate at inspection</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Delivery Punctuality</span>
            <span className="summary-strip-val" style={{ color: '#0284c7' }}>95%</span>
            <span className="summary-strip-sub">On-time drop-offs</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Trust Status</span>
            <span className="summary-strip-val" style={{ color: '#15803d' }}>Verified</span>
            <span className="summary-strip-sub">Aadhaar verified farmer</span>
          </div>
        </div>

        <h3 style={{ margin: '0.5rem 0 0 0', fontSize: '1.05rem', color: '#1e293b' }}>
          💬 Verified Feedback & Comments
        </h3>

        {reviews.length === 0 ? (
          <div className="stat-empty-box">
            <div className="stat-empty-icon">⭐</div>
            <h3>No Customer Reviews Recorded Yet</h3>
            <p>Complete crop sales and deliveries through Cooperative Societies to start collecting 5-star ratings and buyer testimonials!</p>
          </div>
        ) : (
          <div className="stat-items-list">
            {reviews.map((rev, idx) => (
              <div key={idx} className="stat-item-row" style={{ alignItems: 'flex-start' }}>
                <div className="stat-item-left" style={{ alignItems: 'flex-start' }}>
                  <div className="stat-crop-avatar" style={{ background: '#fef3c7', color: '#b45309' }}>
                    👤
                  </div>
                  <div className="stat-item-info">
                    <div className="stat-item-heading">
                      <span className="stat-item-title">{rev.reviewerId?.name || 'Verified Buyer'}</span>
                      <span className="cgc-category" style={{ textTransform: 'capitalize' }}>{rev.reviewerRole || 'Buyer'}</span>
                      <span style={{ color: '#f59e0b', fontSize: '0.9rem' }}>
                        {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}
                      </span>
                    </div>
                    <p style={{ margin: '4px 0 0 0', color: '#334155', fontSize: '0.9rem', lineHeight: '1.4' }}>
                      "{rev.comment || 'Good quality produce, delivered smoothly.'}"
                    </p>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                      {formatDate(rev.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  // 6. TOTAL EARNINGS
  const renderTotalEarnings = () => {
    const earnData = data?.totalEarnings;
    const totalRev = earnData?.totalRevenue || summary?.totalRevenue || 0;
    const topCrops = earnData?.topCrops || [];
    const history = earnData?.revenueHistory || [];

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Lifetime Gross Earnings</span>
            <span className="summary-strip-val">{formatINR(totalRev)}</span>
            <span className="summary-strip-sub">100% direct bank settlements</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Highest Single Sale</span>
            <span className="summary-strip-val">{formatINR(earnData?.highestSale || 0)}</span>
            <span className="summary-strip-sub">record deal</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Average Sale</span>
            <span className="summary-strip-val">{formatINR(earnData?.averageSale || 0)}</span>
            <span className="summary-strip-sub">per harvest batch</span>
          </div>
        </div>

        <h3 style={{ margin: '0.5rem 0 0 0', fontSize: '1.05rem', color: '#1e293b' }}>
          📊 Revenue Contribution by Crop
        </h3>

        <div className="stat-items-list">
          {topCrops.map((crop, idx) => (
            <div key={idx} className="stat-item-row" style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '1.25rem' }}>{getCropEmoji(crop.name)}</span>
                  <span style={{ fontWeight: '700', color: '#0f172a' }}>{crop.name}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span style={{ fontWeight: '800', color: '#15803d' }}>{formatINR(crop.value)}</span>
                  <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: '600' }}>{crop.percent || 0}%</span>
                </div>
              </div>
              <div style={{ height: '8px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${crop.percent || 0}%`, background: 'linear-gradient(90deg, #22c55e, #10b981)', borderRadius: '4px' }}></div>
              </div>
            </div>
          ))}
        </div>

        {history.length > 0 && (
          <div>
            <h3 style={{ margin: '1rem 0 0.5rem 0', fontSize: '1.05rem', color: '#1e293b' }}>
              📈 6-Month Income History
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.5rem' }}>
              {history.map((m, idx) => (
                <div key={idx} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0.75rem', padding: '0.75rem', textAlign: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600', display: 'block' }}>{m.monthYear || m.name}</span>
                  <span style={{ fontSize: '1rem', fontWeight: '800', color: '#0f172a', display: 'block', marginTop: '2px' }}>
                    {formatINR(m.revenue)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </>
    );
  };

  // 7. SUCCESS RATE
  const renderSuccessRate = () => {
    const succData = data?.successRate;
    const rate = succData?.rate ?? summary?.successRate ?? 0;
    const total = succData?.totalListings || summary?.totalListings || 0;
    const sold = succData?.soldListingsCount || summary?.soldListings || 0;
    const active = succData?.activeListingsCount || summary?.activeListings || 0;
    const pending = succData?.pendingOffersCount || summary?.pendingOffers || 0;

    return (
      <>
        <div className="stat-summary-strip">
          <div className="summary-strip-card highlight-card">
            <span className="summary-strip-label">Conversion Rate</span>
            <span className="summary-strip-val">{rate}%</span>
            <span className="summary-strip-sub">successful sell-through</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Total Created Listings</span>
            <span className="summary-strip-val">{total} Crops</span>
            <span className="summary-strip-sub">lifetime volume listed</span>
          </div>
          <div className="summary-strip-card">
            <span className="summary-strip-label">Delivered & Sold</span>
            <span className="summary-strip-val">{sold} Batches</span>
            <span className="summary-strip-sub">successfully completed</span>
          </div>
        </div>

        {/* Math Formula Card */}
        <div className="success-formula-box">
          <div className="formula-header">
            <h4>📐 How Your Success Rate is Calculated</h4>
            <span className="stat-badge badge-grade-a">Transparent Formula</span>
          </div>
          <div className="formula-text">
            Success Rate = ({sold} Sold ÷ {total} Total Listed) × 100 = {rate}%
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#166534' }}>
            This metric measures the percentage of your uploaded crop listings that successfully complete inspection, pricing agreement, and delivery.
          </p>
        </div>

        {/* Funnel Pipeline Steps */}
        <div>
          <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.95rem', color: '#1e293b' }}>
            🔄 Listings Pipeline Breakdown
          </h4>
          <div className="pipeline-steps-grid">
            <div className="pipeline-chip">
              <span className="pipeline-chip-val" style={{ color: '#2563eb' }}>{total}</span>
              <span className="pipeline-chip-lbl">1. Total Listed</span>
            </div>
            <div className="pipeline-chip">
              <span className="pipeline-chip-val" style={{ color: '#0284c7' }}>{active}</span>
              <span className="pipeline-chip-lbl">2. Active on Market</span>
            </div>
            <div className="pipeline-chip">
              <span className="pipeline-chip-val" style={{ color: '#d97706' }}>{pending}</span>
              <span className="pipeline-chip-lbl">3. Price Offered</span>
            </div>
            <div className="pipeline-chip" style={{ background: '#f0fdf4', borderColor: '#86efac' }}>
              <span className="pipeline-chip-val" style={{ color: '#15803d' }}>{sold}</span>
              <span className="pipeline-chip-lbl">4. Successfully Sold</span>
            </div>
          </div>
        </div>

        {/* Actionable Tips */}
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '1rem', padding: '1rem 1.25rem' }}>
          <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', color: '#0f172a' }}>
            💡 3 Tips to Maintain a High Success Rate:
          </h4>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.85rem', color: '#475569', lineHeight: '1.6' }}>
            <li><strong>Use AI Market Price Recommendation:</strong> Price your crops competitively with live APMC rates.</li>
            <li><strong>Ensure Low Moisture & Impurities:</strong> Produce with &lt;5% impurities earns Grade A (+5% premium) without rejections.</li>
            <li><strong>Book Inspection Slots Early:</strong> Use visual appointment booking to deliver harvests without delays.</li>
          </ul>
        </div>
      </>
    );
  };

  // Switch content based on active modal type
  const getModalConfig = () => {
    switch (type) {
      case 'total_crops_sold':
        return {
          icon: '📦',
          gradientClass: 'icon-gradient-gold',
          title: 'Total Types of Crops Sold Overview',
          subtitle: 'All distinct crop types sold, total income earned per crop, and sales history',
          content: renderTotalCropsSold()
        };
      case 'active_listings':
        return {
          icon: '🌾',
          gradientClass: 'icon-gradient-green',
          title: 'Active Farm Listings',
          subtitle: 'Currently listed produce actively receiving offers from societies & buyers',
          content: renderActiveListings()
        };
      case 'pending_offers':
        return {
          icon: '💰',
          gradientClass: 'icon-gradient-gold',
          title: 'Pending Offers & Price Quotes',
          subtitle: 'Society price quotes and buyer bids awaiting your confirmation',
          content: renderPendingOffers()
        };
      case 'month_sales':
        return {
          icon: '💳',
          gradientClass: 'icon-gradient-blue',
          title: "This Month's Sales Performance",
          subtitle: 'All harvests delivered, paid, and settled during this month',
          content: renderMonthSales()
        };
      case 'average_rating':
        return {
          icon: '⭐',
          gradientClass: 'icon-gradient-red',
          title: 'Reputation & Average Rating',
          subtitle: 'Verified feedback and inspection quality score from partners',
          content: renderAverageRating()
        };
      case 'total_earnings':
        return {
          icon: '📈',
          gradientClass: 'icon-gradient-green',
          title: 'Lifetime Total Earnings',
          subtitle: 'Comprehensive financial breakdown of all income generated on KrushiBazaar',
          content: renderTotalEarnings()
        };
      case 'success_rate':
        return {
          icon: '🎯',
          gradientClass: 'icon-gradient-blue',
          title: 'Marketplace Success Rate',
          subtitle: 'Conversion rate of uploaded listings into completed, paid sales',
          content: renderSuccessRate()
        };
      default:
        return null;
    }
  };

  const config = getModalConfig();
  if (!config) return null;

  return createPortal(
    <div className="stat-modal-overlay" onClick={onClose}>
      <div className="stat-modal-container" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="stat-modal-header">
          <div className="stat-modal-title-wrap">
            <div className={`stat-modal-header-icon ${config.gradientClass}`}>
              {config.icon}
            </div>
            <div className="stat-modal-title-text">
              <h2>{config.title}</h2>
              <p>{config.subtitle}</p>
            </div>
          </div>
          <button 
            className="stat-modal-close-btn" 
            onClick={onClose}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        {/* Body */}
        <div className="stat-modal-body">
          {config.content}
        </div>

        {/* Footer */}
        <div className="stat-modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
