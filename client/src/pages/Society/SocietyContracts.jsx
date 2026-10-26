import React, { useState } from 'react';
import './SocietyContracts.css';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

export default function SocietyContracts() {
  const [contracts, setContracts] = useState([
    { id: 'CTR-092', industry: 'ITC Limited', crop: 'Wheat', fulfilled: 45, total: 100, unit: 'Tons', deadline: '2023-11-30', price: '2,850', status: 'active' },
    { id: 'CTR-095', industry: 'Adani Wilmar', crop: 'Soyabean', fulfilled: 120, total: 250, unit: 'Tons', deadline: '2023-10-15', price: '5,100', status: 'delayed' },
    { id: 'CTR-102', industry: 'Patanjali', crop: 'Turmeric', fulfilled: 10, total: 20, unit: 'Tons', deadline: '2023-12-01', price: '11,200', status: 'active' },
  ]);

  const COLORS = ['var(--primary-600, #4caf50)', 'var(--gray-200)'];

  const handleExport = () => {
    alert("Exporting Contracts & Fulfillment Report...");
  };

  return (
    <div className="contracts-container animate-fade-in-up">
      <div className="contracts-header">
        <div className="contracts-header-left">
          <h2>Contract Farming & Quota Tracker</h2>
          <p>Manage long-term contracts with Industries and visually track fulfillment progress.</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn-new-contract" style={{ background: 'white', color: 'var(--text-primary)', border: '1px solid var(--gray-300)' }} onClick={handleExport}>
            📄 Export Report
          </button>
          <button className="btn-new-contract">
            + Create New Contract
          </button>
        </div>
      </div>

      <div className="contracts-grid">
        {contracts.map((contract, index) => {
          const progressData = [
            { name: 'Fulfilled', value: contract.fulfilled },
            { name: 'Remaining', value: contract.total - contract.fulfilled },
          ];
          const percentage = ((contract.fulfilled / contract.total) * 100).toFixed(0);

          return (
            <div key={index} className="contract-card">
              <div className="contract-top">
                <div className="contract-industry">
                  <div className="industry-logo">🏭</div>
                  <div className="industry-info">
                    <h3>{contract.industry}</h3>
                    <span className="contract-id">{contract.id}</span>
                  </div>
                </div>
                <span className={`contract-status ${contract.status}`}>{contract.status}</span>
              </div>

              <div className="quota-section">
                <div style={{ width: '80px', height: '80px', position: 'relative' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={progressData}
                        cx="50%"
                        cy="50%"
                        innerRadius={25}
                        outerRadius={35}
                        startAngle={90}
                        endAngle={-270}
                        dataKey="value"
                        stroke="none"
                      >
                        {progressData.map((entry, idx) => (
                          <Cell key={`cell-${idx}`} fill={COLORS[idx]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: '700' }}>
                    {percentage}%
                  </div>
                </div>
                
                <div className="quota-stats">
                  <div className="quota-label">Delivery Quota ({contract.crop})</div>
                  <div className="quota-amounts">
                    {contract.fulfilled} <span>/ {contract.total} {contract.unit}</span>
                  </div>
                </div>
              </div>

              <div className="contract-details">
                <div className="c-detail">
                  <span>Agreed Price</span>
                  <span>₹{contract.price} / qtl</span>
                </div>
                <div className="c-detail">
                  <span>Delivery Deadline</span>
                  <span style={{ color: contract.status === 'delayed' ? '#b91c1c' : 'inherit' }}>
                    {new Date(contract.deadline).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <button className="btn-fulfill" onClick={() => alert(`Log dispatch for contract ${contract.id}`)}>
                Log New Dispatch
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
