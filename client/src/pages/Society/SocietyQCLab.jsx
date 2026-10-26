import React, { useState } from 'react';
import './SocietyQCLab.css';

export default function SocietyQCLab() {
  const [labTests, setLabTests] = useState([
    { 
      id: 'QC-882', batchId: 'BCH-7782', crop: 'Wheat', date: '2023-09-12', 
      grade: 'A', moisture: 10, impurity: 1, grainSize: 95, certGenerated: true 
    },
    { 
      id: 'QC-885', batchId: 'BCH-7801', crop: 'Soyabean', date: '2023-09-14', 
      grade: 'B', moisture: 14, impurity: 3, grainSize: 85, certGenerated: false 
    },
    { 
      id: 'QC-890', batchId: 'BCH-7812', crop: 'Rice (Basmati)', date: '2023-09-15', 
      grade: 'A', moisture: 11, impurity: 0.5, grainSize: 98, certGenerated: false 
    },
  ]);

  const handleGenerateCert = (id) => {
    setLabTests(tests => tests.map(test => 
      test.id === id ? { ...test, certGenerated: true } : test
    ));
    alert(`Digital Quality Certificate Generated & Attached to Batch for ${id}!`);
  };

  const handleExport = () => {
    alert("Exporting QC Lab Batch Reports...");
  };

  return (
    <div className="qc-container animate-fade-in-up">
      <div className="qc-header">
        <div className="qc-header-left">
          <h2>Smart Quality Control (QC) Lab</h2>
          <p>Log lab test results and generate digital quality certificates to sell at a premium.</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn-new-test" style={{ background: 'white', color: 'var(--text-primary)', border: '1px solid var(--gray-300)' }} onClick={handleExport}>
            📄 Export Report
          </button>
          <button className="btn-new-test">
            + Log New Lab Test
          </button>
        </div>
      </div>

      <div className="qc-grid">
        {labTests.map((test, index) => (
          <div key={index} className="qc-card">
            <div className="qc-card-header">
              <div className="qc-batch-info">
                <h3>🧪 {test.crop}</h3>
                <span className="qc-date">Batch: {test.batchId} • Tested on {test.date}</span>
              </div>
              <div className={`qc-grade ${test.grade.toLowerCase()}`} title={`Grade ${test.grade}`}>
                {test.grade}
              </div>
            </div>

            <div className="qc-metrics">
              {/* Moisture */}
              <div className="metric-row">
                <div className="metric-icon">💧</div>
                <div className="metric-data">
                  <div className="metric-name">
                    <span>Moisture Content</span>
                    <span className="metric-value">{test.moisture}%</span>
                  </div>
                  <div className="metric-bar-bg">
                    <div className="metric-bar-fill" style={{ width: `${Math.min((test.moisture/20)*100, 100)}%`, background: test.moisture < 12 ? 'var(--green-500)' : '#f59e0b' }}></div>
                  </div>
                </div>
              </div>

              {/* Impurity */}
              <div className="metric-row">
                <div className="metric-icon">🍂</div>
                <div className="metric-data">
                  <div className="metric-name">
                    <span>Impurity / Admixture</span>
                    <span className="metric-value">{test.impurity}%</span>
                  </div>
                  <div className="metric-bar-bg">
                    <div className="metric-bar-fill" style={{ width: `${Math.min((test.impurity/5)*100, 100)}%`, background: test.impurity < 2 ? 'var(--green-500)' : '#ef4444' }}></div>
                  </div>
                </div>
              </div>

              {/* Grain Size */}
              <div className="metric-row">
                <div className="metric-icon">📏</div>
                <div className="metric-data">
                  <div className="metric-name">
                    <span>Optimal Grain Size</span>
                    <span className="metric-value">{test.grainSize}%</span>
                  </div>
                  <div className="metric-bar-bg">
                    <div className="metric-bar-fill" style={{ width: `${test.grainSize}%`, background: test.grainSize > 90 ? 'var(--green-500)' : '#f59e0b' }}></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="qc-actions">
              <span className={`certificate-status ${test.certGenerated ? 'generated' : 'pending'}`}>
                {test.certGenerated ? '✅ Certificate Active' : '⏳ No Certificate'}
              </span>
              {test.certGenerated ? (
                <button className="btn-view-cert" onClick={() => alert('Viewing PDF Certificate...')}>
                  View Certificate
                </button>
              ) : (
                <button className="btn-generate-cert" onClick={() => handleGenerateCert(test.id)}>
                  Generate Certificate
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
