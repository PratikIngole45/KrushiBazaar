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
    village: '',
    businessAddress: '',
    pinCode: '',
    companyName: '',
    gstNumber: '',
    tradeLicenseNo: '',
    societyRegNo: '',
    societyType: '',
    establishmentYear: '',
    designation: '',
    profileImage: ''
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        mobileNumber: user.mobileNumber || '',
        state: user.state || '',
        district: user.district || '',
        taluka: user.taluka || '',
        village: user.village || '',
        businessAddress: user.businessAddress || '',
        pinCode: user.pinCode || '',
        companyName: user.companyName || '',
        gstNumber: user.gstNumber || '',
        tradeLicenseNo: user.tradeLicenseNo || '',
        societyRegNo: user.societyRegNo || '',
        societyType: user.societyType || '',
        establishmentYear: user.establishmentYear || '',
        designation: user.designation || '',
        profileImage: user.profileImage || ''
      });
    }
  }, [user]);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5000000) { // 5MB limit
        setError('Image must be less than 5MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          profileImage: reader.result
        }));
        setIsEditing(true); // Auto-enable edit mode so they can save
      };
      reader.readAsDataURL(file);
    }
  };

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
        <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
          {isEditing ? (
            <button className="btn btn-outline" onClick={() => { setIsEditing(false); setError(null); }}>
              Cancel
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => setIsEditing(true)}>
              Edit Profile
            </button>
          )}
          <button className="btn btn-outline" onClick={() => navigate(-1)}>
            ← Back
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 'var(--space-4)' }}>{error}</div>}
      <Toast message={successMsg} onClose={() => setSuccessMsg(null)} />

      <div className="card" style={{ padding: 'var(--space-8)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-6)', marginBottom: 'var(--space-8)' }}>
          <div style={{ position: 'relative' }}>
            {formData.profileImage || user?.profileImage ? (
              <img 
                src={formData.profileImage || user?.profileImage} 
                alt="Profile" 
                style={{ width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--green-500)', cursor: 'pointer' }}
                onClick={() => document.getElementById('profileImageInput').click()}
              />
            ) : (
              <div 
                className="avatar-placeholder" 
                style={{ width: '100px', height: '100px', fontSize: '3rem', background: 'var(--green-100)', color: 'var(--green-800)', cursor: 'pointer', position: 'relative', overflow: 'hidden' }}
                onClick={() => document.getElementById('profileImageInput').click()}
              >
                {((user?.role === 'society' || user?.role === 'buyer' || user?.role === 'industry') && user?.companyName ? user.companyName : user?.name)?.[0]?.toUpperCase() || 'U'}
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(0,0,0,0.5)', color: '#fff', fontSize: '0.7rem', padding: '4px 0', textAlign: 'center' }}>
                  EDIT
                </div>
              </div>
            )}
            <input 
              type="file" 
              id="profileImageInput" 
              accept="image/*" 
              style={{ display: 'none' }} 
              onChange={handleImageUpload} 
            />
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: 'var(--space-2)' }}>
              {(user?.role === 'society' || user?.role === 'buyer' || user?.role === 'industry') && user?.companyName ? user.companyName : user?.name}
            </h2>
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

        {user?.role !== 'society' && (
          <div className="form-group" style={{ marginBottom: 'var(--space-6)' }}>
            <label className="form-label">Full Name</label>
            <input type="text" className="form-input" name="name" value={isEditing ? formData.name : (user?.name || '')} onChange={handleInputChange} disabled={!isEditing} />
          </div>
        )}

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

        {user?.role === 'buyer' && (
          <>
            <div className="form-group" style={{ marginBottom: 'var(--space-6)' }}>
              <label className="form-label">Company Name {user?.companyName ? '🔒' : ''}</label>
              <input type="text" name="companyName" className="form-input" value={isEditing && !user?.companyName ? formData.companyName : (user?.companyName || 'Not Provided')} onChange={handleInputChange} disabled={!isEditing || !!user?.companyName} title={user?.companyName ? "Cannot be changed once set" : ""} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
              <div className="form-group">
                <label className="form-label">GSTIN {user?.gstNumber ? '🔒' : ''}</label>
                <input type="text" name="gstNumber" className="form-input" value={isEditing && !user?.gstNumber ? formData.gstNumber : (user?.gstNumber || 'Not Provided')} onChange={handleInputChange} disabled={!isEditing || !!user?.gstNumber} title={user?.gstNumber ? "Cannot be changed once set" : ""} />
              </div>
              <div className="form-group">
                <label className="form-label">Registration / License No. {user?.tradeLicenseNo ? '🔒' : ''}</label>
                <input type="text" name="tradeLicenseNo" className="form-input" value={isEditing && !user?.tradeLicenseNo ? formData.tradeLicenseNo : (user?.tradeLicenseNo || 'Not Provided')} onChange={handleInputChange} disabled={!isEditing || !!user?.tradeLicenseNo} title={user?.tradeLicenseNo ? "Cannot be changed once set" : ""} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Business Address</label>
                <input type="text" className="form-input" name="businessAddress" value={isEditing ? formData.businessAddress : (user?.businessAddress || '')} onChange={handleInputChange} disabled={!isEditing} />
              </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
              <div className="form-group">
                <label className="form-label">PIN Code</label>
                <input type="text" className="form-input" name="pinCode" value={isEditing ? formData.pinCode : (user?.pinCode || '')} onChange={handleInputChange} disabled={!isEditing} />
              </div>
            </div>
          </>
        )}

        {user?.role === 'society' && (
          <>
            <div className="form-group" style={{ marginBottom: 'var(--space-6)' }}>
              <label className="form-label">Society Name {user?.companyName ? '🔒' : ''}</label>
              <input type="text" name="companyName" className="form-input" value={isEditing && !user?.companyName ? formData.companyName : (user?.companyName || 'Not Provided')} onChange={handleInputChange} disabled={!isEditing || !!user?.companyName} title={user?.companyName ? "Cannot be changed once set" : ""} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
              <div className="form-group">
                <label className="form-label">Society Registration No. {user?.societyRegNo ? '🔒' : ''}</label>
                <input type="text" name="societyRegNo" className="form-input" value={isEditing && !user?.societyRegNo ? formData.societyRegNo : (user?.societyRegNo || 'Not Provided')} onChange={handleInputChange} disabled={!isEditing || !!user?.societyRegNo} title={user?.societyRegNo ? "Cannot be changed once set" : ""} />
              </div>
              <div className="form-group">
                <label className="form-label">License No. {user?.tradeLicenseNo ? '🔒' : ''}</label>
                <input type="text" name="tradeLicenseNo" className="form-input" value={isEditing && !user?.tradeLicenseNo ? formData.tradeLicenseNo : (user?.tradeLicenseNo || 'Not Provided')} onChange={handleInputChange} disabled={!isEditing || !!user?.tradeLicenseNo} title={user?.tradeLicenseNo ? "Cannot be changed once set" : ""} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
              <div className="form-group">
                <label className="form-label">Agricultural Type {user?.societyType ? '🔒' : ''}</label>
                {(!isEditing || !!user?.societyType) ? (
                  <input type="text" className="form-input" value={user?.societyType || 'Not Provided'} disabled title={user?.societyType ? "Cannot be changed once set" : ""} />
                ) : (
                  <select name="societyType" className="form-input" value={formData.societyType} onChange={handleInputChange}>
                    <option value="">Select Type</option>
                    <option value="Agricultural Cooperative">Agricultural Cooperative</option>
                    <option value="APMC">APMC</option>
                    <option value="Farmer Cooperative">Farmer Cooperative</option>
                  </select>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Year of Registration {user?.establishmentYear ? '🔒' : ''}</label>
                <input type="text" name="establishmentYear" className="form-input" value={isEditing && !user?.establishmentYear ? formData.establishmentYear : (user?.establishmentYear || 'Not Provided')} onChange={handleInputChange} disabled={!isEditing || !!user?.establishmentYear} title={user?.establishmentYear ? "Cannot be changed once set" : ""} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
              <div className="form-group">
                <label className="form-label">Authorized Person Name</label>
                <input type="text" className="form-input" name="name" value={isEditing ? formData.name : (user?.name || '')} onChange={handleInputChange} disabled={!isEditing} />
              </div>
              <div className="form-group">
                <label className="form-label">Designation</label>
                {!isEditing ? (
                  <input type="text" className="form-input" value={user?.designation || 'Not Provided'} disabled />
                ) : (
                  <select name="designation" className="form-input" value={formData.designation} onChange={handleInputChange}>
                    <option value="">Select Designation</option>
                    <option value="Manager">Manager</option>
                    <option value="Secretary">Secretary</option>
                    <option value="Chairman">Chairman</option>
                  </select>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Complete Address</label>
                <input type="text" className="form-input" name="businessAddress" value={isEditing ? formData.businessAddress : (user?.businessAddress || '')} onChange={handleInputChange} disabled={!isEditing} />
              </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
              <div className="form-group">
                <label className="form-label">PIN Code</label>
                <input type="text" className="form-input" name="pinCode" value={isEditing ? formData.pinCode : (user?.pinCode || '')} onChange={handleInputChange} disabled={!isEditing} />
              </div>
            </div>
          </>
        )}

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
