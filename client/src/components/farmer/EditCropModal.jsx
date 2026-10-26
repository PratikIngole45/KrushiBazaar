import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { cropCategories, cropsByCategory } from '../../data/mockData';
import { getStates, getDistricts, getTalukas } from '../../data/indianLocations';

export default function EditCropModal({ isOpen, crop, onClose, onUpdated }) {
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, onClose]);

  if (!isOpen || !crop) return null;

  const [form, setForm] = useState({
    cropCategory: crop.cropCategory || '',
    cropName: crop.cropName || '',
    cropVariety: crop.cropVariety || '',
    quantity: crop.quantity || '',
    unit: crop.unit || 'Quintal',
    askingPrice: crop.askingPrice || crop.expectedPrice || '',
    isOrganic: Boolean(crop.isOrganic),
    harvestDate: crop.harvestDate ? new Date(crop.harvestDate).toISOString().split('T')[0] : '',
    description: crop.description || '',
    fullAddress: crop.pickupLocation?.fullAddress || '',
    village: crop.pickupLocation?.village || '',
    taluka: crop.pickupLocation?.taluka || '',
    district: crop.pickupLocation?.district || '',
    state: crop.pickupLocation?.state || 'Maharashtra',
    pincode: crop.pickupLocation?.pincode || '',
    contactNumber: crop.contactNumber || '',
    whatsappNumber: crop.whatsappNumber || ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const states = getStates();
  const districts = getDistricts(form.state);
  const talukas = getTalukas(form.state, form.district);
  const crops = form.cropCategory ? (cropsByCategory[form.cropCategory] || []) : [];

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const updates = { [name]: type === 'checkbox' ? checked : value };
    if (name === 'cropCategory') {
      updates.cropName = '';
      updates.cropVariety = '';
    }
    if (name === 'state') {
      updates.district = '';
      updates.taluka = '';
    }
    if (name === 'district') {
      updates.taluka = '';
    }
    setForm(prev => ({ ...prev, ...updates }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.cropName || !form.cropCategory || !form.quantity || !form.askingPrice) {
      setError('Please fill in all required fields (Crop Name, Category, Quantity, and Asking Price)');
      return;
    }

    if (Number(form.askingPrice) <= 0 || Number(form.quantity) <= 0) {
      setError('Quantity and Asking Price must be greater than zero');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const user = JSON.parse(localStorage.getItem('krushibazaar_user'));
      const token = user?.token;

      const payload = {
        cropName: form.cropName,
        cropCategory: form.cropCategory,
        cropVariety: form.cropVariety,
        description: form.description,
        quantity: Number(form.quantity),
        unit: form.unit,
        askingPrice: Number(form.askingPrice),
        expectedPrice: Number(form.askingPrice),
        isOrganic: form.isOrganic,
        harvestDate: form.harvestDate ? new Date(form.harvestDate) : undefined,
        contactNumber: form.contactNumber,
        whatsappNumber: form.whatsappNumber,
        pickupLocation: {
          fullAddress: form.fullAddress || `${form.village}, ${form.taluka}, ${form.district}`,
          village: form.village,
          taluka: form.taluka,
          district: form.district,
          state: form.state,
          pincode: form.pincode
        }
      };

      const { data } = await axios.put(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings/${crop._id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (onUpdated) onUpdated(data);
      onClose();
    } catch (err) {
      console.error('Update error:', err);
      setError(err.response?.data?.message || err.message || 'Failed to update listing');
    } finally {
      setLoading(false);
    }
  };

  const modalElement = (
    <div 
      className="universal-modal-overlay" 
      onClick={onClose} 
      style={{ 
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999999,
        padding: '20px',
        boxSizing: 'border-box'
      }}
    >
      <div 
        className="universal-modal-content" 
        style={{ 
          background: '#ffffff',
          width: '100%',
          maxWidth: '750px', 
          maxHeight: '90vh', 
          overflowY: 'auto', 
          padding: '28px',
          borderRadius: '20px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(226, 232, 240, 0.8)',
          boxSizing: 'border-box',
          position: 'relative'
        }} 
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
          <div>
            <h2 style={{ margin: 0, color: '#0f172a', fontSize: '1.4rem' }}>✏️ Edit Crop Listing</h2>
            <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.85rem' }}>Update crop specifications, expected rate, and pickup details</p>
          </div>
          <button 
            type="button" 
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#94a3b8' }}
          >
            ×
          </button>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.9rem' }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Crop Classification */}
          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <h4 style={{ margin: '0 0 12px 0', color: '#1e293b', fontSize: '0.95rem' }}>🌱 Crop Classification</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>Crop Category *</label>
                <select 
                  name="cropCategory" 
                  value={form.cropCategory} 
                  onChange={handleChange} 
                  required
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                >
                  <option value="">Select Category</option>
                  {cropCategories.map(c => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>Crop Name *</label>
                {crops.length > 0 ? (
                  <select 
                    name="cropName" 
                    value={form.cropName} 
                    onChange={handleChange} 
                    required
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  >
                    <option value="">Select Crop</option>
                    {crops.map(cropItem => (
                      <option key={cropItem} value={cropItem}>{cropItem}</option>
                    ))}
                    <option value="Other">Other (Specify)</option>
                  </select>
                ) : (
                  <input 
                    name="cropName" 
                    value={form.cropName} 
                    onChange={handleChange} 
                    placeholder="e.g. Soyabean, Wheat" 
                    required
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  />
                )}
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>Variety / Hybrid</label>
                <input 
                  name="cropVariety" 
                  value={form.cropVariety} 
                  onChange={handleChange} 
                  placeholder="e.g. JS 335 Gold, Lokwan"
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>
            </div>
          </div>

          {/* Quantity & Asking Price */}
          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <h4 style={{ margin: '0 0 12px 0', color: '#1e293b', fontSize: '0.95rem' }}>⚖️ Quantity & Farmer Asking Price</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>Available Quantity *</label>
                <input 
                  type="number" 
                  name="quantity" 
                  value={form.quantity} 
                  onChange={handleChange} 
                  min="0.1" 
                  step="any" 
                  required
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>Unit *</label>
                <select 
                  name="unit" 
                  value={form.unit} 
                  onChange={handleChange} 
                  required
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                >
                  <option value="Quintal">Quintal</option>
                  <option value="Kg">Kg</option>
                  <option value="Ton">Ton</option>
                  <option value="Dozen">Dozen</option>
                  <option value="Piece">Piece</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>Farmer Asking Price (₹/{form.unit}) *</label>
                <input 
                  type="number" 
                  name="askingPrice" 
                  value={form.askingPrice} 
                  onChange={handleChange} 
                  min="1" 
                  required
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontWeight: 'bold', color: '#15803d' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', marginTop: '22px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem', color: '#166534', fontWeight: 600 }}>
                  <input 
                    type="checkbox" 
                    name="isOrganic" 
                    checked={form.isOrganic} 
                    onChange={handleChange} 
                    style={{ width: '18px', height: '18px', accentColor: '#16a34a' }}
                  />
                  🌿 100% Organic Certified
                </label>
              </div>
            </div>
          </div>

          {/* Pickup & Farm Location */}
          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <h4 style={{ margin: '0 0 12px 0', color: '#1e293b', fontSize: '0.95rem' }}>📍 Farm & Pickup Location</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>State</label>
                <select 
                  name="state" 
                  value={form.state} 
                  onChange={handleChange} 
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                >
                  {states.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>District</label>
                <select 
                  name="district" 
                  value={form.district} 
                  onChange={handleChange} 
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                >
                  <option value="">Select District</option>
                  {districts.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>Taluka / Tehsil</label>
                <select 
                  name="taluka" 
                  value={form.taluka} 
                  onChange={handleChange} 
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                >
                  <option value="">Select Taluka</option>
                  {talukas.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>Village</label>
                <input 
                  name="village" 
                  value={form.village} 
                  onChange={handleChange} 
                  placeholder="Village name" 
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>
            </div>

            <div style={{ marginTop: '12px' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>Full Farm / Pickup Address</label>
              <input 
                name="fullAddress" 
                value={form.fullAddress} 
                onChange={handleChange} 
                placeholder="Farm Survey No., Landmark, Barshitakli" 
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
            </div>
          </div>

          {/* Description & Contact */}
          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <h4 style={{ margin: '0 0 12px 0', color: '#1e293b', fontSize: '0.95rem' }}>📝 Description & Logistics</h4>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>Crop Description & Quality Notes</label>
              <textarea 
                name="description" 
                value={form.description} 
                onChange={handleChange} 
                rows="3" 
                placeholder="Details about grain moisture, freshness, storage condition..." 
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '12px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>Contact Number</label>
                <input 
                  name="contactNumber" 
                  value={form.contactNumber} 
                  onChange={handleChange} 
                  placeholder="10-digit mobile" 
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>WhatsApp Number</label>
                <input 
                  name="whatsappNumber" 
                  value={form.whatsappNumber} 
                  onChange={handleChange} 
                  placeholder="WhatsApp mobile" 
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
            <button 
              type="button" 
              className="btn btn-outline" 
              onClick={onClose} 
              disabled={loading}
              style={{ padding: '8px 20px', borderRadius: '8px' }}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={loading}
              style={{ padding: '8px 24px', borderRadius: '8px', background: '#16a34a', borderColor: '#16a34a', color: '#fff', fontWeight: 600 }}
            >
              {loading ? 'Saving Changes...' : '💾 Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalElement, document.body);
}
