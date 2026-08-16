import React, { useState } from 'react';
import './SocietyInventoryTracker.css';

export default function SocietyInventoryTracker() {
  const [batches, setBatches] = useState([
    { id: 'BCH-7782', crop: 'Tomatoes', quantity: '4.5 Tons', storedDate: '12 Days Ago', maxShelfLife: 14, daysRemaining: 2 },
    { id: 'BCH-7790', crop: 'Onions', quantity: '12 Tons', storedDate: '1 Month Ago', maxShelfLife: 60, daysRemaining: 30 },
    { id: 'BCH-7801', crop: 'Wheat', quantity: '50 Tons', storedDate: '2 Months Ago', maxShelfLife: 180, daysRemaining: 120 },
    { id: 'BCH-7805', crop: 'Spinach', quantity: '800 Kg', storedDate: '3 Days Ago', maxShelfLife: 5, daysRemaining: 2 },
    { id: 'BCH-7812', crop: 'Potatoes', quantity: '18 Tons', storedDate: '45 Days Ago', maxShelfLife: 90, daysRemaining: 45 },
  ]);

  const handleExport = () => {
    alert("Exporting Inventory Shelf-Life Report...");
  };

  const getProgressColor = (daysRemaining, maxLife) => {
    const ratio = daysRemaining / maxLife;
    if (ratio < 0.2) return '#ef4444'; // Red (Urgent)
    if (ratio < 0.5) return '#f59e0b'; // Yellow (Warning)
    return '#22c55e'; // Green (Safe)
  };

  const urgentBatches = batches.filter(b => (b.daysRemaining / b.maxShelfLife) < 0.2);

  return (
    <div className="inventory-container animate-fade-in-up">
      <div className="inventory-header">
        <div className="inventory-header-left">
          <h2>Inventory Shelf-Life & Spoilage Tracker</h2>
          <p>Monitor exact expiry dates of warehouse batches to prevent spoilage and sell on time.</p>
        </div>
        <button className="btn-export" onClick={handleExport} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', background: 'var(--gray-100)', border: '1px solid var(--gray-300)', borderRadius: '8px', cursor: 'pointer' }}>
          📄 Export Report
        </button>
      </div>

      {urgentBatches.length > 0 && (
        <div className="spoilage-alert-banner">
          ⚠️ Warning: {urgentBatches.length} batch(es) are nearing spoilage! Liquidate them on the Marketplace immediately.
        </div>
      )}

      <div className="inventory-grid">
        {batches.sort((a, b) => (a.daysRemaining / a.maxShelfLife) - (b.daysRemaining / b.maxShelfLife)).map((batch, index) => {
          const ratio = batch.daysRemaining / batch.maxShelfLife;
          const color = getProgressColor(batch.daysRemaining, batch.maxShelfLife);
          const percentLeft = (ratio * 100).toFixed(0);

          return (
            <div key={index} className="batch-card">
              <div className="batch-header">
                <span className="batch-crop">{batch.crop}</span>
                <span className="batch-id">{batch.id}</span>
              </div>
              
              <div className="batch-details">
                <div className="detail-item">
                  <span className="detail-label">Quantity</span>
                  <span className="detail-value">{batch.quantity}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Stored</span>
                  <span className="detail-value">{batch.storedDate}</span>
                </div>
              </div>

              <div className="expiry-section">
                <div className="expiry-top">
                  <span className="expiry-label">Shelf Life Remaining</span>
                  <span className="expiry-days" style={{ color }}>{batch.daysRemaining} Days</span>
                </div>
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${percentLeft}%`, background: color }}></div>
                </div>
              </div>

              <div className="action-footer">
                <button className={`btn-sell-now ${ratio < 0.2 ? 'urgent' : ''}`} onClick={() => alert(`Creating quick sell listing for ${batch.id}`)}>
                  Sell on Marketplace
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
