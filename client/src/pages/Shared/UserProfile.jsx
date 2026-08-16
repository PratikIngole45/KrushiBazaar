import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Toast from '../../components/common/Toast';

export default function UserProfile() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    mobileNumber: '',
    state: '',
    district: '',
    taluka: '',
    village: ''
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        mobileNumber: user.mobileNumber || '',
        state: user.state || '',
        district: user.district || '',
        taluka: user.taluka || '',
        village: user.village || ''
      });
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSave = async () => {
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const response = await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/profile`, formData);
      
      // Update context and local storage
      updateUser(response.data);
      
      setSuccessMsg("Profile updated successfully!");
      setIsEditing(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ padding: 'var(--space-6)', maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: 'var(--space-2)' }}>My Profile</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage your personal information and preferences.</p>
        </div>
        <button className="btn btn-outline" onClick={() => navigate(-1)}>
          ← Back
        </button>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 'var(--space-4)' }}>{error}</div>}
      <Toast message={successMsg} onClose={() => setSuccessMsg(null)} />

      <div className="card" style={{ padding: 'var(--space-8)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-6)', marginBottom: 'var(--space-8)' }}>
          <div className="avatar-placeholder" style={{ width: '100px', height: '100px', fontSize: '3rem', background: 'var(--green-100)', color: 'var(--green-800)' }}>
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: 'var(--space-2)' }}>{user?.name}</h2>
            <span className="badge badge-green" style={{ textTransform: 'capitalize' }}>
              {user?.role}
            </span>
            {user?.krushiId && (
              <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-2)', fontSize: '0.9rem' }}>
                Krushi ID: <strong>{user.krushiId}</strong>
              </p>
            )}
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 'var(--space-6)' }}>
          <label className="form-label">Full Name</label>
          <input type="text" className="form-input" name="name" value={isEditing ? formData.name : (user?.name || '')} onChange={handleInputChange} disabled={!isEditing} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
          <div className="form-group">
            <label className="form-label">Mobile Number</label>
            <input type="text" className="form-input" name="mobileNumber" value={isEditing ? formData.mobileNumber : (user?.mobileNumber || '')} onChange={handleInputChange} disabled={!isEditing} />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address 🔒</label>
            <input type="text" className="form-input" value={user?.email || 'Not Provided'} disabled title="Email cannot be changed" />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
          <div className="form-group">
            <label className="form-label">State</label>
            <input type="text" className="form-input" name="state" value={isEditing ? formData.state : (user?.state || '')} onChange={handleInputChange} disabled={!isEditing} />
          </div>
          <div className="form-group">
            <label className="form-label">District</label>
            <input type="text" className="form-input" name="district" value={isEditing ? formData.district : (user?.district || '')} onChange={handleInputChange} disabled={!isEditing} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-8)' }}>
          <div className="form-group">
            <label className="form-label">Taluka</label>
            <input type="text" className="form-input" name="taluka" value={isEditing ? formData.taluka : (user?.taluka || '')} onChange={handleInputChange} disabled={!isEditing} />
          </div>
          <div className="form-group">
            <label className="form-label">Village</label>
            <input type="text" className="form-input" name="village" value={isEditing ? formData.village : (user?.village || '')} onChange={handleInputChange} disabled={!isEditing} />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-4)', borderTop: '1px solid var(--border-color)', paddingTop: 'var(--space-6)' }}>
          {isEditing ? (
            <>
              <button className="btn btn-outline" onClick={() => { setIsEditing(false); setError(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </>
          ) : (
            <button className="btn btn-primary" onClick={() => setIsEditing(true)}>Edit Profile</button>
          )}
        </div>
      </div>
    </div>
  );
}
