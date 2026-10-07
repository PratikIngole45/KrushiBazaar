import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './AdminDashboard.css';

export default function AdminAnnouncements() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRole, setTargetRole] = useState('all');
  const [type, setType] = useState('info');
  const [editingId, setEditingId] = useState(null);
  const [expiresInHours, setExpiresInHours] = useState('0');

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/announcements`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnnouncements(res.data);
    } catch (error) {
      console.error('Failed to fetch announcements', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!title || !message) return alert('Please enter both a title and message.');

    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const payload = { title, message, targetRole, type };
      
      if (expiresInHours !== '0') {
        payload.expiresInHours = expiresInHours;
      } else if (editingId) {
        payload.expiresInHours = 0; // Clear expiration if set to never during edit
      }

      if (editingId) {
        await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/announcements/${editingId}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        alert('Broadcast updated successfully!');
      } else {
        await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/announcements`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        alert('Broadcast sent successfully!');
      }
      
      cancelEdit();
      fetchAnnouncements();
    } catch (error) {
      console.error('Failed to save broadcast', error);
      alert('Failed to save broadcast');
    }
  };

  const handleEdit = (announcement) => {
    setEditingId(announcement._id);
    setTitle(announcement.title);
    setMessage(announcement.message);
    setTargetRole(announcement.targetRole);
    setType(announcement.type);
    setExpiresInHours('0'); // Default to 0 on edit unless we want to calculate remaining hours
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setTitle('');
    setMessage('');
    setTargetRole('all');
    setType('info');
    setExpiresInHours('0');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this broadcast?')) return;
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/announcements/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchAnnouncements();
    } catch (error) {
      console.error('Failed to delete broadcast', error);
      alert('Failed to delete broadcast');
    }
  };

  return (
    <div className="admin-dashboard animate-fade-in">
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <h1 className="page-title">📢 Global Broadcast System</h1>
        <p className="page-subtitle">Send critical announcements to users instantly.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: 'var(--space-6)' }}>
        
        {/* Broadcast Form */}
        <div className="card" style={{ padding: 'var(--space-6)', height: 'fit-content' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: 'var(--space-5)' }}>
            <div className="icon-gradient-blue" style={{ width: '40px', height: '40px', fontSize: '1.2rem' }}>✍️</div>
            <h3 style={{ margin: 0 }}>{editingId ? 'Edit Broadcast' : 'Compose Broadcast'}</h3>
          </div>
          
          <form onSubmit={handleBroadcast}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
              <label style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>Headline / Title</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="E.g., System Maintenance" 
                value={title} 
                onChange={e => setTitle(e.target.value)} 
                required 
                style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'var(--gray-50)' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
              <label style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>Message</label>
              <textarea 
                className="input-field" 
                rows="5" 
                placeholder="Write your announcement here..." 
                value={message} 
                onChange={e => setMessage(e.target.value)} 
                required 
                style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'var(--gray-50)', resize: 'vertical' }}
              />
            </div>
            
            <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-5)', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', flex: '1 1 150px' }}>
                <label style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>Target Audience</label>
                <select 
                  className="input-field" 
                  value={targetRole} 
                  onChange={e => setTargetRole(e.target.value)}
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'var(--gray-50)' }}
                >
                  <option value="all">Everyone</option>
                  <option value="farmer">Only Farmers</option>
                  <option value="buyer">Only Buyers</option>
                  <option value="society">Only Societies</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', flex: '1 1 150px' }}>
                <label style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>Alert Type</label>
                <select 
                  className="input-field" 
                  value={type} 
                  onChange={e => setType(e.target.value)}
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'var(--gray-50)' }}
                >
                  <option value="info">Info (Blue)</option>
                  <option value="success">Success (Green)</option>
                  <option value="warning">Warning (Yellow)</option>
                  <option value="error">Critical (Red)</option>
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', flex: '1 1 150px' }}>
                <label style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>Auto Expire</label>
                <select 
                  className="input-field" 
                  value={expiresInHours} 
                  onChange={e => setExpiresInHours(e.target.value)}
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'var(--gray-50)' }}
                >
                  <option value="0">Never (Manual Delete)</option>
                  <option value="1">1 Hour</option>
                  <option value="24">24 Hours (1 Day)</option>
                  <option value="72">72 Hours (3 Days)</option>
                  <option value="168">1 Week</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
              <button type="submit" className="btn btn-primary" style={{ flex: 1, padding: '14px', fontSize: '1rem', fontWeight: 600, borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}>
                <span>🚀</span> {editingId ? 'Update Broadcast' : 'Send Broadcast'}
              </button>
              {editingId && (
                <button type="button" onClick={cancelEdit} className="btn" style={{ padding: '14px', fontSize: '1rem', fontWeight: 600, borderRadius: '8px', border: '1px solid var(--gray-300)', backgroundColor: 'white', color: 'var(--text-secondary)' }}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* History */}
        <div className="card" style={{ padding: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Broadcast History</h3>
          
          {loading ? (
            <div className="spinner" style={{ margin: '40px auto' }}></div>
          ) : announcements.length === 0 ? (
            <div className="empty-state" style={{ padding: '40px' }}>
              <div className="empty-icon" style={{ fontSize: '2rem', width: '60px', height: '60px' }}>📢</div>
              <h3>No announcements</h3>
              <p style={{ fontSize: '0.9rem' }}>You haven't sent any broadcasts yet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {announcements.map(a => (
                <div key={a._id} style={{ 
                  padding: 'var(--space-4)', 
                  borderRadius: 'var(--radius-md)', 
                  borderLeft: `4px solid ${a.type === 'error' ? '#ef4444' : a.type === 'warning' ? '#eab308' : a.type === 'success' ? '#22c55e' : '#3b82f6'}`,
                  backgroundColor: 'var(--gray-50)',
                  border: '1px solid var(--gray-200)',
                  borderLeftWidth: '4px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', alignItems: 'flex-start' }}>
                    <span style={{ fontWeight: 600, fontSize: '1.05rem', color: 'var(--text-primary)', paddingRight: '10px' }}>{a.title}</span>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{new Date(a.createdAt).toLocaleString()}</span>
                      <button onClick={() => handleEdit(a)} title="Edit Broadcast" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', padding: '0 4px' }}>✏️</button>
                      <button onClick={() => handleDelete(a._id)} title="Delete Broadcast" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', padding: '0 4px' }}>🗑️</button>
                    </div>
                  </div>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>{a.message}</p>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <span className="badge badge-gray" style={{ fontSize: '0.7rem' }}>🎯 Audience: {a.targetRole.toUpperCase()}</span>
                    <span className="badge badge-gray" style={{ fontSize: '0.7rem' }}>💬 Type: {a.type.toUpperCase()}</span>
                    {a.expiresAt && (
                      <span className="badge badge-gray" style={{ fontSize: '0.7rem', color: '#ef4444', backgroundColor: '#fef2f2' }}>
                        ⏳ Expires: {new Date(a.expiresAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
