import React, { useState } from 'react';
import './SocietyFarmerCRM.css';

export default function SocietyFarmerCRM() {
  // Dummy Data for Farmers associated with this Society
  const [farmers, setFarmers] = useState([
    { id: 'FMR-8921', name: 'Ramesh Kumar', region: 'Vidarbha', reliability: 95, activeCredit: 15000, creditType: 'Fertilizer Advance', lastSupply: '2 days ago' },
    { id: 'FMR-8933', name: 'Suresh Patil', region: 'Marathwada', reliability: 82, activeCredit: 0, creditType: 'None', lastSupply: '1 week ago' },
    { id: 'FMR-8945', name: 'Anand Rao', region: 'Khandesh', reliability: 98, activeCredit: 25000, creditType: 'Seed Loan', lastSupply: 'Yesterday' },
    { id: 'FMR-8950', name: 'Prakash Deshmukh', region: 'Vidarbha', reliability: 65, activeCredit: 5000, creditType: 'Cash Advance', lastSupply: '3 weeks ago' },
    { id: 'FMR-8962', name: 'Vijay Singh', region: 'Marathwada', reliability: 88, activeCredit: 12000, creditType: 'Equipment Lease', lastSupply: '5 days ago' },
  ]);

  const handleExport = () => {
    alert("Exporting Farmer CRM data to PDF/CSV...");
  };

  const getScoreClass = (score) => {
    if (score >= 90) return 'high';
    if (score >= 75) return 'medium';
    return 'low';
  };

  return (
    <div className="crm-container animate-fade-in-up">
      <div className="crm-header">
        <div className="crm-header-left">
          <h2>Farmer CRM & Credit Management</h2>
          <p>Manage your network of supplying farmers, track reliability scores, and issue advance loans/credits.</p>
        </div>
        <div className="crm-actions">
          <button className="btn-export" onClick={handleExport}>
            📄 Export Report
          </button>
          <button className="btn-add-farmer">
            + Onboard New Farmer
          </button>
        </div>
      </div>

      <div className="crm-table-wrapper">
        <table className="crm-table">
          <thead>
            <tr>
              <th>Farmer Details</th>
              <th>Region</th>
              <th>Reliability Score</th>
              <th>Active Credit / Loan</th>
              <th>Last Supply</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {farmers.map((farmer, index) => (
              <tr key={index}>
                <td>
                  <div className="farmer-info">
                    <div className="farmer-avatar">
                      {farmer.name.charAt(0)}
                    </div>
                    <div className="farmer-details">
                      <span className="farmer-name">{farmer.name}</span>
                      <span className="farmer-id">{farmer.id}</span>
                    </div>
                  </div>
                </td>
                <td>{farmer.region}</td>
                <td>
                  <span className={`score-badge ${getScoreClass(farmer.reliability)}`}>
                    ★ {farmer.reliability}/100
                  </span>
                </td>
                <td>
                  <div className="credit-status">
                    <span className="credit-amount" style={{ color: farmer.activeCredit > 0 ? '#b91c1c' : 'var(--text-primary)' }}>
                      ₹{farmer.activeCredit.toLocaleString()}
                    </span>
                    <span className="credit-type">{farmer.creditType}</span>
                  </div>
                </td>
                <td style={{ color: 'var(--text-secondary)' }}>{farmer.lastSupply}</td>
                <td>
                  <button className="btn-action" onClick={() => alert(`Opening profile for ${farmer.name}`)}>
                    View / Edit Credit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
