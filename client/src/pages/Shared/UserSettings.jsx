import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import Toast from '../../components/common/Toast';

export default function UserSettings() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  
  const [prefLoading, setPrefLoading] = useState(false);
  
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passForm, setPassForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passLoading, setPassLoading] = useState(false);
  const [passError, setPassError] = useState(null);
  const [passSuccess, setPassSuccess] = useState(null);

  // Initialize preferences from user context
  const [preferences, setPreferences] = useState({
    pushNotifications: true,
    emailUpdates: true
  });

  useEffect(() => {
    if (user?.preferences) {
      setPreferences({
        pushNotifications: user.preferences.pushNotifications ?? true,
        emailUpdates: user.preferences.emailUpdates ?? true
      });
    }
  }, [user]);

  const handlePreferenceChange = async (key, value) => {
    // Optimistic UI update
    const newPrefs = { ...preferences, [key]: value };
    setPreferences(newPrefs);
    
    setPrefLoading(true);
    try {
      const response = await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/preferences`, newPrefs);
      // Update global context
      updateUser({ preferences: response.data.preferences });
    } catch (err) {
      console.error('Failed to update preferences', err);
      // Revert on failure
      setPreferences(preferences);
    } finally {
      setPrefLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(null);
    
    if (passForm.newPassword !== passForm.confirmPassword) {
      setPassError('New passwords do not match');
      return;
    }
    if (passForm.newPassword.length < 6) {
      setPassError('New password must be at least 6 characters');
      return;
    }
    
    setPassLoading(true);
    try {
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/update-password`, {
        currentPassword: passForm.currentPassword,
        newPassword: passForm.newPassword
      });
      setPassSuccess('Password successfully updated!');
      setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setShowPasswordForm(false), 3000);
    } catch (err) {
      setPassError(err.response?.data?.message || 'Failed to update password');
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ padding: 'var(--space-6)', maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: 'var(--space-2)' }}>Settings</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage your application preferences and security.</p>
        </div>
        <button className="btn btn-outline" onClick={() => navigate(-1)}>
          ← Back
        </button>
      </div>

      <div className="card" style={{ padding: 'var(--space-8)' }}>
        <h3 style={{ fontSize: '1.25rem', marginBottom: 'var(--space-4)', borderBottom: '1px solid var(--border-color)', paddingBottom: 'var(--space-3)' }}>
          Notifications
        </h3>
        
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '1rem' }}>Push Notifications</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Receive real-time alerts for market price changes.</p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <label className="checkbox-label" style={{ margin: 0 }}>
              <input 
                type="checkbox" 
                checked={preferences.pushNotifications}
                onChange={(e) => handlePreferenceChange('pushNotifications', e.target.checked)}
                disabled={prefLoading}
              />
            </label>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '1rem' }}>Email Updates</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Get weekly summaries of your activity and transactions.</p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <label className="checkbox-label" style={{ margin: 0 }}>
              <input 
                type="checkbox" 
                checked={preferences.emailUpdates}
                onChange={(e) => handlePreferenceChange('emailUpdates', e.target.checked)}
                disabled={prefLoading}
              />
            </label>
          </div>
        </div>

        <h3 style={{ fontSize: '1.25rem', marginBottom: 'var(--space-4)', borderBottom: '1px solid var(--border-color)', paddingBottom: 'var(--space-3)', marginTop: 'var(--space-8)' }}>
          Security
        </h3>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '1rem' }}>Change Password</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Ensure your account is using a long, random password to stay secure.</p>
          </div>
          <button 
            className="btn btn-outline btn-sm" 
            onClick={() => setShowPasswordForm(!showPasswordForm)}
          >
            {showPasswordForm ? 'Cancel' : 'Update'}
          </button>
        </div>

        {showPasswordForm && (
          <div style={{ background: 'var(--bg-secondary)', padding: 'var(--space-6)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-6)' }}>
            {passError && <div className="alert alert-error" style={{ marginBottom: 'var(--space-4)' }}>{passError}</div>}
            <Toast message={passSuccess} onClose={() => setPassSuccess(null)} />
            
            <form onSubmit={handlePasswordChange}>
              <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                <label className="form-label">Current Password</label>
                <input 
                  type="password" 
                  className="form-input" 
                  required
                  value={passForm.currentPassword}
                  onChange={(e) => setPassForm({...passForm, currentPassword: e.target.value})}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input 
                    type="password" 
                    className="form-input" 
                    required
                    value={passForm.newPassword}
                    onChange={(e) => setPassForm({...passForm, newPassword: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm New Password</label>
                  <input 
                    type="password" 
                    className="form-input" 
                    required
                    value={passForm.confirmPassword}
                    onChange={(e) => setPassForm({...passForm, confirmPassword: e.target.value})}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={passLoading}>
                  {passLoading ? 'Updating...' : 'Save Password'}
                </button>
              </div>
            </form>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-secondary)' }}>Two-Factor Authentication</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Add additional security to your KrushiBazaar account.</p>
          </div>
          <button className="btn btn-outline btn-sm" disabled title="Coming Soon">Coming Soon</button>
        </div>

      </div>
    </div>
  );
}
