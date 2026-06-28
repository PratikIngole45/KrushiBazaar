import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './AdminDashboard.css'; // Reuse dashboard styles

export default function AdminAppeals() {
  const { user } = useAuth();
  const [appeals, setAppeals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAppeals = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/appeals`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setAppeals(res.data);
      } catch (error) {
        console.error('Failed to fetch appeals', error);
      } finally {
        setLoading(false);
      }
    };
    fetchAppeals();
  }, []);

  const handleResolveAppeal = async (appealId) => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/appeals/${appealId}/resolve`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAppeals(appeals.filter(a => a._id !== appealId));
    } catch (error) {
      console.error('Failed to resolve appeal', error);
      alert('Failed to resolve appeal');
    }
  };

  if (loading) return <div className="spinner" style={{ margin: '40px auto' }}></div>;

  return (
    <div className="admin-dashboard animate-fade-in">
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <h1 className="page-title">📩 Pending Suspension Appeals</h1>
        <p className="page-subtitle">Review requests from suspended users</p>
      </div>

      <div className="premium-table-card">
        {appeals.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Mobile Number</th>
                  <th>Message</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {appeals.map(appeal => (
                  <tr key={appeal._id}>
                    <td style={{ fontWeight: 600 }}>{appeal.mobileNumber}</td>
                    <td style={{ maxWidth: '400px', whiteSpace: 'normal', lineHeight: '1.4' }}>
                      "{appeal.message}"
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {new Date(appeal.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => handleResolveAppeal(appeal._id)}
                      >
                        Mark Resolved
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: 'var(--text-secondary)' }}>No pending appeals at this time.</p>
        )}
      </div>
    </div>
  );
}
