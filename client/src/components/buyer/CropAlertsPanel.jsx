import { useState, useEffect } from 'react';
import axios from 'axios';
import { cropCategories } from '../../data/mockData';
import { getStates, getDistricts } from '../../data/indianLocations';

export default function CropAlertsPanel() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    cropCategory: '', cropName: '', maxPrice: '', state: 'Maharashtra', district: ''
  });

  const states = getStates();
  const districts = getDistricts(form.state);

  const fetchAlerts = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/crop-alerts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAlerts(data);
    } catch (error) {
      console.error('Failed to fetch alerts', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => {
      const updates = { ...prev, [name]: value };
      if (name === 'state') updates.district = '';
      return updates;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/crop-alerts`, form, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowForm(false);
      setForm({ cropCategory: '', cropName: '', maxPrice: '', state: 'Maharashtra', district: '' });
      fetchAlerts();
    } catch (error) {
      console.error('Failed to create alert', error);
      alert('Failed to create alert');
    }
  };

  const handleDelete = async (id) => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/crop-alerts/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchAlerts();
    } catch (error) {
      console.error('Failed to delete alert', error);
    }
  };

  return (
    <div className="card" style={{ padding: 'var(--space-6)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
        <h3 style={{ margin: 0 }}>🚨 Crop Alerts</h3>
        <button className="btn btn-sm btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ New Alert'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} style={{ background: 'var(--bg-light)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
            <div>
              <label className="form-label" style={{ fontSize: '0.8rem' }}>Category *</label>
              <select name="cropCategory" className="form-select" style={{ padding: '4px 8px', fontSize: '0.9rem' }} value={form.cropCategory} onChange={handleChange} required>
                <option value="">Select Category</option>
                {cropCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '0.8rem' }}>Crop Name</label>
              <input type="text" name="cropName" className="form-input" style={{ padding: '4px 8px', fontSize: '0.9rem' }} placeholder="e.g. Soyabean" value={form.cropName} onChange={handleChange} />
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '0.8rem' }}>Max Price (₹)</label>
              <input type="number" name="maxPrice" className="form-input" style={{ padding: '4px 8px', fontSize: '0.9rem' }} placeholder="Max budget" value={form.maxPrice} onChange={handleChange} />
            </div>
            <div>
              <label className="form-label" style={{ fontSize: '0.8rem' }}>State</label>
              <select name="state" className="form-select" style={{ padding: '4px 8px', fontSize: '0.9rem' }} value={form.state} onChange={handleChange}>
                <option value="">Any State</option>
                {states.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label className="form-label" style={{ fontSize: '0.8rem' }}>District</label>
              <select name="district" className="form-select" style={{ padding: '4px 8px', fontSize: '0.9rem' }} value={form.district} onChange={handleChange} disabled={!form.state}>
                <option value="">Any District</option>
                {districts.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-sm btn-accent" style={{ width: '100%' }}>Save Alert</button>
        </form>
      )}

      {loading ? (
        <div className="spinner"></div>
      ) : alerts.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {alerts.map(alert => (
            <div key={alert._id} style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: 'var(--space-3)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ display: 'block', marginBottom: '4px' }}>
                  {alert.cropName || cropCategories.find(c => c.id === alert.cropCategory)?.name}
                </strong>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {alert.maxPrice && <span style={{ marginRight: '8px' }}>Under ₹{alert.maxPrice}</span>}
                  {(alert.district || alert.state) && <span>📍 {alert.district || 'Anywhere'}, {alert.state || 'Anywhere'}</span>}
                </div>
              </div>
              <button
                className="btn-icon"
                style={{ color: 'var(--error)' }}
                onClick={() => handleDelete(alert._id)}
                title="Delete Alert"
              >
                🗑️
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: 'var(--space-4)', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          No alerts set. Create one to get notified when matching crops are listed!
        </div>
      )}
    </div>
  );
}
