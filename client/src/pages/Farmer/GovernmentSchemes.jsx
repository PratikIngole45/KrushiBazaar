import { useState, useEffect } from 'react';
import axios from 'axios';
import './GovernmentSchemes.css';

export default function GovernmentSchemes() {
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    const fetchSchemes = async () => {
      try {
        const url = filter 
          ? `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/schemes?category=${filter}`
          : `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/schemes`;
        const { data } = await axios.get(url);
        setSchemes(data);
      } catch (error) {
        console.error('Failed to fetch schemes', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSchemes();
  }, [filter]);

  return (
    <div className="schemes-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">🏛️ Government Schemes</h1>
          <p className="page-subtitle">Discover agricultural subsidies, loans, and training programs</p>
        </div>
      </div>

      <div className="schemes-filters" style={{ marginBottom: 'var(--space-6)' }}>
        <button className={`btn ${filter === '' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilter('')}>All</button>
        <button className={`btn ${filter === 'Central Government' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilter('Central Government')}>Central</button>
        <button className={`btn ${filter === 'State Government' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilter('State Government')}>State</button>
        <button className={`btn ${filter === 'Subsidy' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilter('Subsidy')}>Subsidies</button>
        <button className={`btn ${filter === 'Loan' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilter('Loan')}>Loans</button>
      </div>

      {loading ? (
        <div className="spinner"></div>
      ) : schemes.length > 0 ? (
        <div className="schemes-grid">
          {schemes.map((scheme) => (
            <div key={scheme._id} className="scheme-card card">
              <div className="scheme-header">
                <span className="badge badge-green">{scheme.category}</span>
                {scheme.isActive && <span className="status-active">Active ✅</span>}
              </div>
              <h3 className="scheme-title">{scheme.title}</h3>
              <p className="scheme-desc">{scheme.description}</p>
              
              <div className="scheme-details">
                <div><strong>Eligibility:</strong> {scheme.eligibility}</div>
                <div><strong>Benefits:</strong> {scheme.benefits}</div>
              </div>

              <div className="scheme-actions">
                <a 
                  href={scheme.applicationLink || '#'} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: 'var(--space-4)' }}
                >
                  Apply Now →
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state card">
          <div className="empty-icon">📄</div>
          <h3>No schemes found</h3>
          <p>Check back later for new programs and subsidies.</p>
        </div>
      )}
    </div>
  );
}
