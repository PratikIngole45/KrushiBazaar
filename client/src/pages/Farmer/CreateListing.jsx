import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { cropCategories, cropsByCategory } from '../../data/mockData';
import { getStates, getDistricts, getTalukas } from '../../data/indianLocations';
import LocationPickerMap from '../../components/farmer/LocationPickerMap';
import './CreateListing.css';

export default function CreateListing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [locationWarning, setLocationWarning] = useState('');
  const [form, setForm] = useState({
    cropCategory: '', cropName: '', cropVariety: '', description: '',
    quantity: '', unit: 'Quintal', harvestDate: '',
    qualityGrade: 'A', isOrganic: false, moisturePercentage: 12,
    askingPrice: '', expectedPrice: '', minimumPrice: '',
    state: user?.state || 'Maharashtra', 
    district: user?.district || '', 
    taluka: user?.taluka || '', 
    village: user?.village || '', 
    address: '',
    contactNumber: user?.mobileNumber || '', 
    whatsappNumber: user?.mobileNumber || '',
    otherCropCategory: '', otherCropName: '',
    otherState: '', otherDistrict: '', otherTaluka: ''
  });

  useEffect(() => {
    if (user) {
      setForm(prev => ({
        ...prev,
        state: prev.state || user.state || 'Maharashtra',
        district: prev.district || user.district || '',
        taluka: prev.taluka || user.taluka || '',
        village: prev.village || user.village || '',
        contactNumber: prev.contactNumber || user.mobileNumber || '',
        whatsappNumber: prev.whatsappNumber || user.mobileNumber || ''
      }));
    }
  }, [user]);

  const [mapCoords, setMapCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [images, setImages] = useState([]);

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    if (images.length + files.length > 3) {
      alert('You can only upload up to 3 images.');
      return;
    }

    const totalNewSize = files.reduce((acc, file) => acc + file.size, 0);
    const existingSize = images.reduce((acc, img) => acc + (img.length * (3/4)), 0);
    
    if (totalNewSize + existingSize > 5 * 1024 * 1024) {
      alert('Total image size cannot exceed 5MB. Please upload smaller images.');
      return;
    }

    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages(prev => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const states = getStates();
  const districts = getDistricts(form.state);
  const talukas = getTalukas(form.state, form.district);
  const crops = form.cropCategory ? (cropsByCategory[form.cropCategory] || []) : [];

  const [priceRecommendation, setPriceRecommendation] = useState(null);
  const [loadingRecommendation, setLoadingRecommendation] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const updates = { [name]: type === 'checkbox' ? checked : value };
    if (name === 'cropCategory') { updates.cropName = ''; updates.cropVariety = ''; }
    if (name === 'state') { updates.district = ''; updates.taluka = ''; }
    if (name === 'district') { updates.taluka = ''; }
    setForm(prev => ({ ...prev, ...updates }));
    if (errors[name]) {
      setErrors(prev => {
        const newErrs = { ...prev };
        delete newErrs[name];
        return newErrs;
      });
    }
  };

  const handleNextStep = () => {
    const newErrors = {};
    if (step === 1) {
      if (!form.cropCategory) newErrors.cropCategory = 'Category is required';
      if (form.cropCategory === 'Other' && !form.otherCropCategory?.trim()) newErrors.otherCropCategory = 'Category name is required';
      
      if (!form.cropName) newErrors.cropName = 'Crop name is required';
      if ((form.cropName === 'Other' || form.cropCategory === 'Other') && !form.otherCropName?.trim()) newErrors.otherCropName = 'Crop name is required';

      if (!form.quantity) newErrors.quantity = 'Quantity is required';
      else if (Number(form.quantity) <= 0) newErrors.quantity = 'Must be > 0';
      if (!form.unit) newErrors.unit = 'Unit is required';
      if (images.length === 0) newErrors.images = 'At least 1 crop photo is required';
    } else if (step === 2) {
      if (!form.qualityGrade) newErrors.qualityGrade = 'Quality grade is required';
      const priceVal = form.askingPrice || form.expectedPrice;
      if (!priceVal) newErrors.askingPrice = 'Asking price is required';
      else if (Number(priceVal) <= 0) newErrors.askingPrice = 'Must be > 0';
      else if (priceRecommendation && Number(priceVal) < priceRecommendation.minPrice) {
        newErrors.askingPrice = `Cannot be lower than the Government MSP of ₹${Math.floor(priceRecommendation.minPrice)}`;
      }
    } else if (step === 3) {
      if (!form.state) newErrors.state = 'State is required';
      if (form.state === 'Other' && !form.otherState?.trim()) newErrors.otherState = 'State name is required';
      
      if (!form.district) newErrors.district = 'District is required';
      if (form.district === 'Other' && !form.otherDistrict?.trim()) newErrors.otherDistrict = 'District name is required';
      
      if (!form.taluka) newErrors.taluka = 'Taluka is required';
      if (form.taluka === 'Other' && !form.otherTaluka?.trim()) newErrors.otherTaluka = 'Taluka name is required';
      if (!form.address) newErrors.address = 'Pickup address is required';
      if (!form.contactNumber) newErrors.contactNumber = 'Contact number is required';
      else if (form.contactNumber.length !== 10) newErrors.contactNumber = 'Must be exactly 10 digits';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setStep(prev => Math.min(prev + 1, 4));
  };

  const prevStep = () => setStep(prev => Math.max(prev - 1, 1));

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const selectedCrop = form.cropCategory === 'Other' ? form.otherCropName : form.cropName;
    if (step === 2 && selectedCrop) {
      const fetchRecommendation = async () => {
        setLoadingRecommendation(true);
        try {
          const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
          const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/insights/price-recommendation`, {
            params: {
              cropName: selectedCrop,
              cropCategory: form.cropCategory === 'Other' ? form.otherCropCategory : form.cropCategory,
              district: form.district || user?.district || '',
              state: form.state || user?.state || 'Maharashtra',
              qualityGrade: form.qualityGrade,
              isOrganic: form.isOrganic,
              moisturePercentage: form.moisturePercentage
            },
            headers: { Authorization: `Bearer ${token}` }
          });
          setPriceRecommendation(data);
        } catch (error) {
          console.error("Failed to fetch price recommendation", error);
        } finally {
          setLoadingRecommendation(false);
        }
      };
      fetchRecommendation();
    }
  }, [
    step, 
    form.cropName, 
    form.otherCropName, 
    form.cropCategory, 
    form.otherCropCategory, 
    form.district, 
    form.state, 
    form.qualityGrade, 
    form.isOrganic, 
    form.moisturePercentage, 
    user
  ]);

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }
    setLocating(true);
    setLocationWarning('');
    navigator.geolocation.getCurrentPosition(async (position) => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      const accuracy = position.coords.accuracy;

      if (accuracy > 2000) {
        setLocationWarning('Note: Low accuracy detected (likely an ISP location like Pune). Please use the Search bar for exact village.');
      }

      setMapCoords({ lat, lon });

      try {
        const { data } = await axios.get(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&accept-language=en`);
        const addr = data.address || {};

        // Translation map for common local strings returned by OSM without English tags
        const localToEnglish = {
          'बार्शीटाकळी': 'Barshi Takli',
          'अकोला': 'Akola',
          'अकोट': 'Akot',
          'तेल्हारा': 'Telhara',
          'बाळापूर': 'Balapur',
          'पातूर': 'Patur',
          'मूर्तीजापूर': 'Murtizapur',
          'महाराष्ट्र': 'Maharashtra'
        };

        const translate = (str) => {
          if (!str) return '';
          let translated = str;
          Object.keys(localToEnglish).forEach(key => {
            if (translated.includes(key)) {
              translated = translated.replace(new RegExp(key, 'g'), localToEnglish[key]);
            }
          });
          return translated;
        };

        const rawState = translate(addr.state || '');
        const matchedState = getStates().find(s => s.toLowerCase().replace(/[^a-z0-9]/g, '') === rawState.toLowerCase().replace(/[^a-z0-9]/g, '')) || rawState;
        
        const rawDistrictStr = addr.state_district?.replace(' District', '') || addr.county?.replace(' District', '') || '';
        const rawDistrict = translate(rawDistrictStr).toLowerCase().replace(/[^a-z0-9]/g, '');
        const districtsList = matchedState ? getDistricts(matchedState) : [];
        const matchedDistrict = districtsList.find(d => d.toLowerCase().replace(/[^a-z0-9]/g, '') === rawDistrict) || translate(rawDistrictStr);

        const rawTalukaStr = addr.county || '';
        const rawTaluka = translate(rawTalukaStr).toLowerCase().replace(/[^a-z0-9]/g, '');
        const talukasList = (matchedState && matchedDistrict) ? getTalukas(matchedState, matchedDistrict) : [];
        const matchedTaluka = talukasList.find(t => t.toLowerCase().replace(/[^a-z0-9]/g, '') === rawTaluka) || translate(rawTalukaStr);

        setForm(prev => ({
          ...prev,
          address: translate(data.display_name || ''),
          state: matchedState,
          district: matchedDistrict,
          taluka: matchedTaluka,
          village: translate(addr.village || addr.suburb || addr.town || addr.city || '')
        }));

        // Clear errors for fields updated by geolocation
        setErrors(prev => {
          const newErrs = { ...prev };
          delete newErrs.address;
          delete newErrs.state;
          delete newErrs.district;
          delete newErrs.taluka;
          return newErrs;
        });
      } catch (err) {
        console.error('Failed to fetch address details from coordinates', err);
        setLocationWarning('Could not fetch address details for this location. Please try again.');
      } finally {
        setLocating(false);
      }
    }, () => {
      setLocationWarning('Unable to retrieve your location. Please check browser permissions.');
      setLocating(false);
    }, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    });
  };

  const handleLocationPicked = (data) => {
    // Translation map for common local strings
    const localToEnglish = {
      'बार्शीटाकळी': 'Barshi Takli',
      'अकोला': 'Akola',
      'अकोट': 'Akot',
      'तेल्हारा': 'Telhara',
      'बाळापूर': 'Balapur',
      'पातूर': 'Patur',
      'मूर्तीजापूर': 'Murtizapur',
      'महाराष्ट्र': 'Maharashtra'
    };

    const translate = (str) => {
      if (!str) return '';
      let translated = str;
      Object.keys(localToEnglish).forEach(key => {
        if (translated.includes(key)) {
          translated = translated.replace(new RegExp(key, 'g'), localToEnglish[key]);
        }
      });
      return translated;
    };

    const rawState = translate(data.state || '');
    const matchedState = getStates().find(s => s.toLowerCase().replace(/[^a-z0-9]/g, '') === rawState.toLowerCase().replace(/[^a-z0-9]/g, '')) || rawState;
    
    const rawDistrictStr = data.district || '';
    const rawDistrict = translate(rawDistrictStr).toLowerCase().replace(/[^a-z0-9]/g, '');
    const districtsList = matchedState ? getDistricts(matchedState) : [];
    const matchedDistrict = districtsList.find(d => d.toLowerCase().replace(/[^a-z0-9]/g, '') === rawDistrict) || translate(rawDistrictStr);

    const rawTalukaStr = data.taluka || '';
    const rawTaluka = translate(rawTalukaStr).toLowerCase().replace(/[^a-z0-9]/g, '');
    const talukasList = (matchedState && matchedDistrict) ? getTalukas(matchedState, matchedDistrict) : [];
    const matchedTaluka = talukasList.find(t => t.toLowerCase().replace(/[^a-z0-9]/g, '') === rawTaluka) || translate(rawTalukaStr);

    setForm(prev => ({
      ...prev,
      address: translate(data.address || ''),
      state: matchedState,
      district: matchedDistrict,
      taluka: matchedTaluka,
      village: translate(data.village || '')
    }));
    setMapCoords({ lat: data.lat, lon: data.lon });
    
    // Clear errors when updating from map
    setErrors(prev => {
      const newErrs = { ...prev };
      delete newErrs.address;
      delete newErrs.state;
      delete newErrs.district;
      delete newErrs.taluka;
      return newErrs;
    });
    setLocationWarning('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSubmitError('');
    try {
      const askingPriceNum = Number(form.askingPrice || form.expectedPrice);
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings`, {
        ...form,
        askingPrice: askingPriceNum,
        expectedPrice: askingPriceNum,
        minimumPrice: askingPriceNum,
        cropCategory: form.cropCategory === 'Other' ? form.otherCropCategory.trim() : form.cropCategory,
        cropName: (form.cropCategory === 'Other' || form.cropName === 'Other') ? form.otherCropName.trim() : form.cropName,
        state: form.state === 'Other' ? form.otherState.trim() : form.state,
        district: form.district === 'Other' ? form.otherDistrict.trim() : form.district,
        taluka: form.taluka === 'Other' ? form.otherTaluka.trim() : form.taluka,
        images,
        pickupLocation: {
          fullAddress: form.address,
          state: form.state === 'Other' ? form.otherState.trim() : form.state,
          district: form.district === 'Other' ? form.otherDistrict.trim() : form.district,
          taluka: form.taluka === 'Other' ? form.otherTaluka.trim() : form.taluka,
          village: form.village
        }
      });
      setShowSuccessModal(true);
    } catch (err) {
      console.error(err);
      const errorMessage = err.response?.data?.errors?.[0]?.message 
        || err.response?.data?.message 
        || err.message;
      setSubmitError('Failed to publish crop: ' + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const stepLabels = ['Crop Details', 'Quality & Price', 'Location', 'Review & Publish'];

  return (
    <div className="create-listing-page animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">➕ Add New Crop</h1>
        <p className="page-subtitle">Add your crop for sale in 4 simple steps</p>
      </div>

      {/* Stepper */}
      <div className="stepper">
        {stepLabels.map((label, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center' }}>
            <div className={`step ${step > i + 1 ? 'completed' : step === i + 1 ? 'active' : 'inactive'}`}>
              <span className="step-number">{step > i + 1 ? '✓' : i + 1}</span>
              <span className="step-label">{label}</span>
            </div>
            {i < 3 && <div className={`step-line ${step > i + 1 ? 'completed' : ''}`} />}
          </div>
        ))}
      </div>

      <div className="listing-form card">
        {/* Step 1: Crop Details */}
        {step === 1 && (
          <div className="form-step animate-fade-in">
            <h2 className="form-step-title">🌾 Crop Details</h2>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Crop Category *</label>
                <select name="cropCategory" className="form-select" value={form.cropCategory} onChange={handleChange}>
                  <option value="">Select Category</option>
                  {cropCategories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                  <option value="Other">Other (Specify)</option>
                </select>
                {form.cropCategory === 'Other' && (
                  <input type="text" name="otherCropCategory" className="form-input" style={{ marginTop: '8px' }} placeholder="Type crop category" value={form.otherCropCategory} onChange={handleChange} />
                )}
                {errors.cropCategory && <div className="error-text">{errors.cropCategory}</div>}
                {errors.otherCropCategory && <div className="error-text">{errors.otherCropCategory}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Crop Name *</label>
                <select name="cropName" className="form-select" value={form.cropCategory === 'Other' ? 'Other' : form.cropName} onChange={handleChange} disabled={!form.cropCategory && form.cropCategory !== 'Other'}>
                  {form.cropCategory === 'Other' ? (
                    <option value="Other">Custom Crop</option>
                  ) : (
                    <>
                      <option value="">Select Crop</option>
                      {crops.map(c => <option key={c} value={c}>{c}</option>)}
                      <option value="Other">Other (Specify)</option>
                    </>
                  )}
                </select>
                {(form.cropName === 'Other' || form.cropCategory === 'Other') && (
                  <input type="text" name="otherCropName" className="form-input" style={{ marginTop: '8px' }} placeholder="Type crop name" value={form.otherCropName} onChange={handleChange} />
                )}
                {errors.cropName && <div className="error-text">{errors.cropName}</div>}
                {errors.otherCropName && <div className="error-text">{errors.otherCropName}</div>}
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Variety</label>
                <input type="text" name="cropVariety" className="form-input" placeholder="e.g., Yellow, Local, Bold" value={form.cropVariety} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label className="form-label">Harvest Date</label>
                <input type="date" name="harvestDate" className="form-input" value={form.harvestDate} onChange={handleChange} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Quantity Available *</label>
                <input type="number" name="quantity" className="form-input" placeholder="Enter quantity" value={form.quantity} onChange={handleChange} min="1" />
                {errors.quantity && <div className="error-text">{errors.quantity}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Unit *</label>
                <select name="unit" className="form-select" value={form.unit} onChange={handleChange}>
                  <option value="Kg">Kg</option>
                  <option value="Quintal">Quintal</option>
                  <option value="Ton">Ton</option>
                  <option value="Dozen">Dozen</option>
                  <option value="Piece">Piece</option>
                </select>
                {errors.unit && <div className="error-text">{errors.unit}</div>}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea name="description" className="form-textarea" placeholder="Describe your crop — quality, storage, any special details..." value={form.description} onChange={handleChange} rows={4} />
            </div>

            <div className="form-group">
              <label className="form-label">Crop Photos (Max 3)</label>
              <div className="image-upload-container">
                <input type="file" id="cropImages" accept="image/*" multiple onChange={handleImageUpload} style={{ display: 'none' }} />
                <label htmlFor="cropImages" className="image-upload-box">
                  <span className="upload-icon">📸</span>
                  <span>Click to add photos</span>
                </label>
                
                {images.length > 0 && (
                  <div className="image-preview-strip">
                    {images.map((img, idx) => (
                      <div key={idx} className="image-preview-item">
                        <img src={img} alt={`Preview ${idx + 1}`} />
                        <button type="button" className="remove-image-btn" onClick={() => removeImage(idx)}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {errors.images && <div className="error-text">{errors.images}</div>}
            </div>
          </div>
        )}

        {/* Step 2: Quality & Price */}
        {step === 2 && (
          <div className="form-step animate-fade-in">
            <h2 className="form-step-title">💰 Quality & Pricing</h2>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Quality Grade *</label>
                <div className="radio-group">
                  {['Premium', 'A', 'B', 'C'].map(g => (
                    <label key={g} className={`radio-card ${form.qualityGrade === g ? 'selected' : ''}`}>
                      <input type="radio" name="qualityGrade" value={g} checked={form.qualityGrade === g} onChange={handleChange} />
                      <span>{g}</span>
                    </label>
                  ))}
                </div>
                {errors.qualityGrade && <div className="error-text">{errors.qualityGrade}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">
                  Organic
                  <span className="toggle-wrapper">
                    <input type="checkbox" name="isOrganic" checked={form.isOrganic} onChange={handleChange} className="toggle-input" />
                    <span className="toggle-slider" />
                  </span>
                </label>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Moisture Percentage: {form.moisturePercentage}%</label>
              <input type="range" name="moisturePercentage" min="0" max="30" value={form.moisturePercentage} onChange={handleChange} className="range-input" />
              <div className="range-labels">
                <span>0%</span><span>15%</span><span>30%</span>
              </div>
            </div>
            <div className="pricing-section">
              {loadingRecommendation ? (
                <div className="pricing-helper" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div className="spinner" style={{ width: 20, height: 20 }}></div>
                  <div>Calculating Price Suggestion for {form.cropName || 'crop'}...</div>
                </div>
              ) : priceRecommendation && priceRecommendation.recommendedPrice > 0 ? (
                <div className="pricing-helper" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', width: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div className="pricing-helper-icon">📊</div>
                      <div>
                        <div style={{ fontWeight: 700, color: '#166534', fontSize: '0.94rem' }}>
                          Market Price Advisory
                        </div>
                        <div style={{ fontSize: '0.82rem', color: '#374151' }}>
                          {priceRecommendation.message}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ background: '#16a34a', color: '#ffffff', border: 'none', fontWeight: '700', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      onClick={() => {
                        const recPrice = priceRecommendation.recommendedPrice;
                        setForm(prev => ({
                          ...prev,
                          askingPrice: recPrice,
                          expectedPrice: recPrice,
                          minimumPrice: recPrice
                        }));
                        setErrors(prev => {
                          const newErrs = { ...prev };
                          delete newErrs.askingPrice;
                          delete newErrs.expectedPrice;
                          delete newErrs.minimumPrice;
                          return newErrs;
                        });
                      }}
                    >
                      ✨ Auto-Fill Price
                    </button>
                  </div>

                  {/* 3 Metric Cards: Recommended Range, Live Mandi Rate, and Govt MSP Safety Net */}
                  <div className="pricing-cards-grid">
                    <div className="pricing-metric-card recommended">
                      <div className="pricing-metric-title">
                        <span>🎯 Recommended Selling Range</span>
                      </div>
                      <div className="pricing-metric-value" style={{ color: '#15803d' }}>
                        ₹{priceRecommendation.minRange?.toLocaleString('en-IN')} — ₹{priceRecommendation.maxRange?.toLocaleString('en-IN')}
                        <span style={{ fontSize: '0.78rem', fontWeight: 500, color: '#4b5563', marginLeft: '4px' }}>/ {form.unit}</span>
                      </div>
                      <div className="pricing-metric-subtext">
                        Grade {form.qualityGrade || 'A'} • Optimal selling window
                      </div>
                    </div>

                    <div className="pricing-metric-card mandi">
                      <div className="pricing-metric-title">
                        <span>📊 {priceRecommendation.mandiLocation || 'APMC Mandi'} Rate</span>
                      </div>
                      <div className="pricing-metric-value" style={{ color: '#1d4ed8' }}>
                        ₹{(priceRecommendation.currentMandiPrice || priceRecommendation.basePrice)?.toLocaleString('en-IN')}
                        <span style={{ fontSize: '0.78rem', fontWeight: 500, color: '#4b5563', marginLeft: '4px' }}>/ {form.unit}</span>
                      </div>
                      <div className="pricing-metric-subtext">
                        Live APMC auction trading average
                      </div>
                    </div>

                    <div className="pricing-metric-card msp">
                      <div className="pricing-metric-title">
                        <span>🏛️ Govt. MSP (Floor Safety Net)</span>
                      </div>
                      <div className="pricing-metric-value" style={{ color: '#c2410c' }}>
                        ₹{priceRecommendation.minPrice?.toLocaleString('en-IN')}
                        <span style={{ fontSize: '0.78rem', fontWeight: 500, color: '#4b5563', marginLeft: '4px' }}>/ {form.unit}</span>
                      </div>
                      <div className="pricing-metric-subtext">
                        Statutory Minimum Support Price floor
                      </div>
                    </div>
                  </div>

                  <div className="pricing-explanation-note">
                    <strong>💡 Pricing Insight:</strong> The <strong>Govt. MSP (₹{priceRecommendation.minPrice?.toLocaleString('en-IN')})</strong> is the official statutory safety net set by the Central Government below which produce shouldn't sell. The <strong>APMC Mandi Rate (₹{(priceRecommendation.currentMandiPrice || priceRecommendation.basePrice)?.toLocaleString('en-IN')})</strong> is today's open market auction rate in {priceRecommendation.mandiLocation || 'the local market'}. Our Price Advisory recommends <strong>₹{priceRecommendation.minRange?.toLocaleString('en-IN')} — ₹{priceRecommendation.maxRange?.toLocaleString('en-IN')}</strong> to maximize your earnings for Grade {form.qualityGrade || 'A'} quality.
                  </div>
                </div>
              ) : null}
              <div className="form-row">
                <div className="form-group" style={{ maxWidth: '500px' }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                    <span>Farmer's Asking Price (₹ per {form.unit}) *</span>
                    {priceRecommendation && priceRecommendation.minPrice > 0 && (
                      <span style={{ fontSize: '0.78rem', color: '#15803d', fontWeight: 'normal' }}>
                        Govt. MSP Floor: ₹{priceRecommendation.minPrice?.toLocaleString('en-IN')}
                      </span>
                    )}
                  </label>
                  <div className="input-with-prefix">
                    <span className="input-prefix">₹</span>
                    <input 
                      type="number" 
                      name="askingPrice" 
                      className="form-input" 
                      placeholder="e.g., 5400" 
                      value={form.askingPrice || form.expectedPrice || ''} 
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm(prev => ({ ...prev, askingPrice: val, expectedPrice: val, minimumPrice: val }));
                        if (errors.askingPrice) setErrors(prev => { const n = { ...prev }; delete n.askingPrice; return n; });
                      }} 
                      min="0" 
                    />
                  </div>
                  <span className="form-hint">
                    Enter the single price you require for your crop. This will serve as your asking price and reference point for evaluating society offers.
                  </span>
                  {errors.askingPrice && <div className="error-text">{errors.askingPrice}</div>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Location */}
        {step === 3 && (
          <div className="form-step animate-fade-in">
            <h2 className="form-step-title">📍 Pickup Location & Contact</h2>
            
            <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', padding: '12px 16px', borderRadius: '8px', marginBottom: '24px', color: '#166534', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>💡</span>
              <span><strong>Tip:</strong> Save time by using the map to auto-fill your exact address! You can <strong>Use My GPS</strong>, <strong>Search</strong> for your village, or manually type it in the fields below.</span>
            </div>

            <div style={{ marginBottom: '32px' }}>
              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                Map Location
                <button type="button" className="btn btn-outline btn-sm" onClick={handleGetLocation} disabled={locating} style={{ padding: '4px 12px', fontSize: '0.8rem' }}>
                  {locating ? '📍 Locating...' : '📍 Use My GPS Location'}
                </button>
              </label>
              
              {locationWarning && (
                <div style={{ padding: '10px 14px', backgroundColor: '#fffbeb', color: '#b45309', borderRadius: '8px', borderLeft: '4px solid #f59e0b', fontSize: '0.85rem', marginBottom: '12px' }}>
                  ⚠️ {locationWarning}
                </div>
              )}

              <LocationPickerMap initialCoords={mapCoords} onLocationChange={handleLocationPicked} />
            </div>

            <h3 style={{ fontSize: '1rem', color: '#374151', marginBottom: '16px', fontWeight: '600' }}>Or enter manually:</h3>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">State *</label>
                <select name="state" className="form-select" value={form.state} onChange={handleChange}>
                  <option value="">Select State</option>
                  {states.map(s => <option key={s} value={s}>{s}</option>)}
                  {form.state && form.state !== 'Other' && !states.includes(form.state) && <option key={form.state} value={form.state}>{form.state}</option>}
                  <option value="Other">Other (Specify)</option>
                </select>
                {form.state === 'Other' && (
                  <input type="text" name="otherState" className="form-input" style={{ marginTop: '8px' }} placeholder="Type your state" value={form.otherState} onChange={handleChange} />
                )}
                {errors.state && <div className="error-text">{errors.state}</div>}
                {errors.otherState && <div className="error-text">{errors.otherState}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">District *</label>
                <select name="district" className="form-select" value={form.district} onChange={handleChange} disabled={!form.state}>
                  <option value="">Select District</option>
                  {districts.map(d => <option key={d} value={d}>{d}</option>)}
                  {form.district && form.district !== 'Other' && !districts.includes(form.district) && <option key={form.district} value={form.district}>{form.district}</option>}
                  <option value="Other">Other (Specify)</option>
                </select>
                {form.district === 'Other' && (
                  <input type="text" name="otherDistrict" className="form-input" style={{ marginTop: '8px' }} placeholder="Type your district" value={form.otherDistrict} onChange={handleChange} />
                )}
                {errors.district && <div className="error-text">{errors.district}</div>}
                {errors.otherDistrict && <div className="error-text">{errors.otherDistrict}</div>}
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Taluka *</label>
                <select name="taluka" className="form-select" value={form.taluka} onChange={handleChange} disabled={!form.district}>
                  <option value="">Select Taluka</option>
                  {talukas.map(t => <option key={t} value={t}>{t}</option>)}
                  {form.taluka && form.taluka !== 'Other' && !talukas.includes(form.taluka) && <option key={form.taluka} value={form.taluka}>{form.taluka}</option>}
                  <option value="Other">Other (Specify)</option>
                </select>
                {form.taluka === 'Other' && (
                  <input type="text" name="otherTaluka" className="form-input" style={{ marginTop: '8px' }} placeholder="Type your taluka" value={form.otherTaluka} onChange={handleChange} />
                )}
                {errors.taluka && <div className="error-text">{errors.taluka}</div>}
                {errors.otherTaluka && <div className="error-text">{errors.otherTaluka}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Village</label>
                <input type="text" name="village" className="form-input" placeholder="Enter village name" value={form.village} onChange={handleChange} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Pickup Address *</label>
              <textarea name="address" className="form-textarea" placeholder="Enter full address where buyer can pick up the crop" value={form.address} onChange={handleChange} rows={2} />
              {errors.address && <div className="error-text">{errors.address}</div>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Contact Number *</label>
                <div className="input-with-prefix">
                  <span className="input-prefix">+91</span>
                  <input type="tel" name="contactNumber" className="form-input" placeholder="Enter mobile number" value={form.contactNumber} onChange={handleChange} maxLength={10} />
                </div>
                {errors.contactNumber && <div className="error-text">{errors.contactNumber}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">WhatsApp Number</label>
                <div className="input-with-prefix">
                  <span className="input-prefix">+91</span>
                  <input type="tel" name="whatsappNumber" className="form-input" placeholder="Enter WhatsApp number" value={form.whatsappNumber} onChange={handleChange} maxLength={10} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review */}
        {step === 4 && (
          <div className="form-step animate-fade-in">
            <h2 className="form-step-title">✅ Review & Publish</h2>
            <div className="review-grid">
              <div className="review-section">
                <h4>Crop Details</h4>
                <div className="review-item"><span>Category:</span> <strong>{cropCategories.find(c => c.id === form.cropCategory)?.name || '—'}</strong></div>
                <div className="review-item"><span>Crop:</span> <strong>{form.cropName || '—'}</strong></div>
                <div className="review-item"><span>Variety:</span> <strong>{form.cropVariety || '—'}</strong></div>
                <div className="review-item"><span>Quantity:</span> <strong>{form.quantity} {form.unit}</strong></div>
                <div className="review-item"><span>Quality:</span> <strong>{form.qualityGrade}</strong></div>
                <div className="review-item"><span>Organic:</span> <strong>{form.isOrganic ? 'Yes ✅' : 'No'}</strong></div>
              </div>
              <div className="review-section">
                <h4>Pricing</h4>
                <div className="review-item"><span>Farmer's Asking Price:</span> <strong className="price-tag">₹{(form.askingPrice || form.expectedPrice) || '—'}/{form.unit}</strong></div>
              </div>
              <div className="review-section">
                <h4>Location</h4>
                <div className="review-item"><span>Address:</span> <strong>{form.address || '—'}</strong></div>
                <div className="review-item"><span>Location:</span> <strong>{[form.village, form.taluka, form.district, form.state].filter(Boolean).join(', ')}</strong></div>
              </div>
              <div className="review-section">
                <h4>Contact</h4>
                <div className="review-item"><span>Mobile:</span> <strong>+91 {form.contactNumber || '—'}</strong></div>
                <div className="review-item"><span>WhatsApp:</span> <strong>+91 {form.whatsappNumber || '—'}</strong></div>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="form-nav">
          {step > 1 && (
            <button type="button" className="btn btn-ghost" onClick={prevStep}>← Previous</button>
          )}
          <div style={{ flex: 1 }} />
          {step < 4 ? (
            <button type="button" className="btn btn-primary" onClick={handleNextStep}>
              Next Step →
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
              {submitError && (
                <div className="error-alert" style={{ color: '#ef4444', backgroundColor: '#fee2e2', padding: '10px 16px', borderRadius: '8px', fontSize: '0.9rem', fontWeight: '500', width: '100%', textAlign: 'right' }}>
                  ⚠️ {submitError}
                </div>
              )}
              <button type="button" className="btn btn-accent btn-lg" disabled={loading} onClick={handleSubmit}>
                {loading ? 'Submitting...' : '🚀 Submit for Procurement'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="success-modal-overlay">
          <div className="success-modal-card">
            <div className="success-icon-wrapper">
              ✓
            </div>
            <h2>Request Submitted!</h2>
            <p>Your crop procurement request has been sent to the Agricultural Society. They will review it shortly.</p>
            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '14px', fontSize: '1rem', borderRadius: '12px' }}
              onClick={() => navigate('/farmer/my-listings')}
            >
              Go to My Crops
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
