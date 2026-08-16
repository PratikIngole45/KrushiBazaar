import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './AdminDashboard.css';

export default function AdminSchemes() {
  const { user } = useAuth();
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [currentScheme, setCurrentScheme] = useState({
    title: '', description: '', category: 'Central Government', eligibility: '', benefits: '', applicationLink: '', isActive: true
  });
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    fetchSchemes();
  }, []);

  const fetchSchemes = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/schemes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSchemes(res.data);
    } catch (error) {
      console.error('Failed to fetch schemes', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (scheme = null) => {
    if (scheme) {
      setCurrentScheme(scheme);
      setIsEditing(true);
    } else {
      setCurrentScheme({ title: '', description: '', category: 'Central Government', eligibility: '', benefits: '', applicationLink: '', isActive: true });
      setIsEditing(false);
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const url = `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/schemes`;
      
      if (isEditing) {
        await axios.put(`${url}/${currentScheme._id}`, currentScheme, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await axios.post(url, currentScheme, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      
      setModalOpen(false);
      fetchSchemes();
    } catch (error) {
      console.error('Failed to save scheme', error);
      alert('Failed to save scheme');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this scheme?')) return;
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/schemes/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchSchemes();
    } catch (error) {
      console.error('Failed to delete scheme', error);
      alert('Failed to delete scheme');
    }
  };

  const handleToggleStatus = async (scheme) => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/schemes/${scheme._id}`, 
      { isActive: !scheme.isActive }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchSchemes();
    } catch (error) {
      console.error('Failed to toggle status', error);
    }
  };

  return (
    <div className="admin-dashboard animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 className="page-title">🏛️ Government Schemes</h1>
          <p className="page-subtitle">Manage the agricultural schemes visible to farmers.</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          + Add New Scheme
        </button>
      </div>

      <div className="premium-table-card">
        {loading ? (
          <div className="spinner" style={{ margin: '40px auto' }}></div>
        ) : schemes.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Scheme Name</th>
                  <th>Category</th>
                  <th>Benefits</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {schemes.map(scheme => (
                  <tr key={scheme._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{scheme.title}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {scheme.description.length > 50 ? scheme.description.substring(0, 50) + '...' : scheme.description}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-blue">{scheme.category}</span>
                    </td>
                    <td style={{ maxWidth: '250px' }}>
                      <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.9rem' }}>
                        {scheme.benefits}
                      </div>
                    </td>
                    <td>
                      <button 
                        className={`badge ${scheme.isActive ? 'badge-premium-green' : 'badge-gray'}`}
                        style={{ border: 'none', cursor: 'pointer' }}
                        onClick={() => handleToggleStatus(scheme)}
                      >
                        {scheme.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button className="btn btn-sm btn-outline" onClick={() => handleOpenModal(scheme)}>
                          Edit
                        </button>
                        <button 
                          className="btn btn-sm" 
                          style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca' }}
                          onClick={() => handleDelete(scheme._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">🏛️</div>
            <h3>No schemes available</h3>
            <p>Click "Add New Scheme" to create one.</p>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', zIndex: 999999, overflowY: 'auto' }}>
          <div className="card" style={{ padding: 'var(--space-6)', width: '100%', maxWidth: '600px', backgroundColor: 'white', maxHeight: 'none', margin: '100px auto 40px auto' }}>
            <h3 style={{ marginBottom: 'var(--space-5)' }}>
              {isEditing ? 'Edit Scheme' : 'Add New Scheme'}
            </h3>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>Scheme Title</label>
                <input type="text" className="input-field" value={currentScheme.title} onChange={e => setCurrentScheme({...currentScheme, title: e.target.value})} required style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'var(--gray-50)' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>Category</label>
                <select className="input-field" value={currentScheme.category} onChange={e => setCurrentScheme({...currentScheme, category: e.target.value})} required style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'var(--gray-50)' }}>
                  <option value="Central Government">Central Government</option>
                  <option value="State Government">State Government</option>
                  <option value="Subsidy">Subsidy</option>
                  <option value="Loan">Loan</option>
                  <option value="Training">Training</option>
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>Description</label>
                <textarea className="input-field" rows="3" value={currentScheme.description} onChange={e => setCurrentScheme({...currentScheme, description: e.target.value})} required style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'var(--gray-50)', resize: 'vertical' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>Eligibility Criteria</label>
                <textarea className="input-field" rows="2" value={currentScheme.eligibility} onChange={e => setCurrentScheme({...currentScheme, eligibility: e.target.value})} required style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'var(--gray-50)', resize: 'vertical' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>Benefits</label>
                <textarea className="input-field" rows="2" value={currentScheme.benefits} onChange={e => setCurrentScheme({...currentScheme, benefits: e.target.value})} required style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'var(--gray-50)', resize: 'vertical' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>Application Link</label>
                <input type="url" className="input-field" value={currentScheme.applicationLink} onChange={e => setCurrentScheme({...currentScheme, applicationLink: e.target.value})} placeholder="https://..." required style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'var(--gray-50)' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{isEditing ? 'Save Changes' : 'Create Scheme'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
