import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getStates, getDistricts, getTalukas } from '../../data/indianLocations';
import Navbar from '../../components/common/Navbar';
import './AuthPages.css';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') || 'farmer';
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [form, setForm] = useState({
    role: initialRole,
    mobile: '',
    email: '',
    password: '',
    confirmPassword: '',
    otp: '',
    name: '',
    state: 'Maharashtra',
    district: '',
    taluka: '',
    village: '',
    companyName: '',
    buyerType: 'Trader',
    societyRegNo: '',
    gstNumber: '',
    industryType: 'Food Processing',
    societyType: 'Agricultural Cooperative',
    establishmentYear: '',
    designation: 'Manager',
    tradeLicenseNo: '',
    businessAddress: '',
    pinCode: '',
    otherState: '',
    otherDistrict: '',
    otherTaluka: '',
  });
  const [errors, setErrors] = useState({});
  const [resendCooldown, setResendCooldown] = useState(0);
  const [alreadyRegistered, setAlreadyRegistered] = useState(null);
  const cooldownRef = useRef(null);
  const lastSentEmailRef = useRef('');
  const { register, sendOtp, resendOtp, verifyOtp, loading, error } = useAuth();
  const navigate = useNavigate();

  const states = getStates();
  const districts = getDistricts(form.state);
  const talukas = getTalukas(form.state, form.district);

  // Cooldown countdown timer
  useEffect(() => {
    if (resendCooldown > 0) {
      cooldownRef.current = setTimeout(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearTimeout(cooldownRef.current);
  }, [resendCooldown]);

  // Start cooldown when OTP is first sent (entering step 2)
  const startCooldown = (seconds = 60) => {
    setResendCooldown(seconds);
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    const res = await resendOtp(form.email);
    if (res.success) {
      startCooldown(30);
      setErrors((prev) => ({ ...prev, otp: '' }));
    } else {
      if (res.waitTime > 0) {
        startCooldown(res.waitTime);
      }
      setErrors((prev) => ({ ...prev, otp: res.error }));
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const updates = { [name]: value };

    // Reset dependent fields
    if (name === 'state') { updates.district = ''; updates.taluka = ''; }
    if (name === 'district') { updates.taluka = ''; }

    setForm((prev) => ({ ...prev, ...updates }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validateStep1 = () => {
    const err = {};
    if (!form.mobile || !/^[6-9]\d{9}$/.test(form.mobile)) err.mobile = 'Enter valid 10-digit mobile number';
    if (!form.email || !/^\S+@\S+\.\S+$/.test(form.email)) err.email = 'Enter a valid email address';
    if (!form.password || form.password.length < 6) err.password = 'Password must be at least 6 characters';
    if (form.password !== form.confirmPassword) err.confirmPassword = 'Passwords do not match';
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const validateStep2 = () => {
    const err = {};
    if (!form.otp || form.otp.length !== 6) err.otp = 'Enter 6-digit OTP';
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const validateStep3 = () => {
    const err = {};
    if (!form.name.trim()) err.name = 'Name is required';
    if (!form.state) err.state = 'Select state';
    if (form.state === 'Other' && !form.otherState?.trim()) err.otherState = 'State name is required';

    if (!form.district) err.district = 'Select district';
    if (form.district === 'Other' && !form.otherDistrict?.trim()) err.otherDistrict = 'District name is required';

    if (!form.taluka) err.taluka = 'Select taluka';
    if (form.taluka === 'Other' && !form.otherTaluka?.trim()) err.otherTaluka = 'Taluka name is required';

    if (form.role === 'farmer' && !form.village.trim()) err.village = 'Village is required';

    if (form.role === 'buyer') {
      if (!form.companyName.trim()) err.companyName = 'Company / Business Name is required';
      if (!form.businessAddress.trim()) err.businessAddress = 'Business Address is required';
      if (!form.pinCode.trim()) err.pinCode = 'PIN Code is required';
    }

    if (form.role === 'society') {
      if (!form.companyName.trim()) err.companyName = 'Society Name is required';
      if (!form.societyRegNo.trim()) err.societyRegNo = 'Society Registration No. is required';
      if (!form.tradeLicenseNo.trim()) err.tradeLicenseNo = 'License No. is required';
      if (!form.name.trim()) err.name = 'Authorized Person Name is required';
      if (!form.businessAddress.trim()) err.businessAddress = 'Complete Address is required';
      if (!form.pinCode.trim()) err.pinCode = 'PIN Code is required';
      if (form.role === 'society' && !form.village.trim()) err.village = 'Village / City is required';
    }
    
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleNext = async () => {
    if (step === 1 && validateStep1()) {
      // If the user went back to Step 1 but didn't change their email, and we are still in the cooldown period,
      // just seamlessly transition them back to Step 2 without hitting the API and causing a rate-limit error.
      if (form.email === lastSentEmailRef.current && resendCooldown > 0) {
        setStep(2);
        setErrors((prev) => ({ ...prev, email: '' }));
        return;
      }

      const res = await sendOtp(form.email);

      // If success OR if backend says OTP was recently sent (cooldown error), proceed to Step 2!
      if (res.success || (res.error && res.error.includes('Please wait'))) {
        lastSentEmailRef.current = form.email;
        // Only restart cooldown if it was an actual new send, otherwise leave frontend cooldown alone if it's running
        if (res.success) startCooldown(30);
        setStep(2);
        setErrors((prev) => ({ ...prev, email: '' }));
      } else {
        if (isAlreadyExistsError(res.error)) {
          setAlreadyRegistered(res.error);
        } else {
          setErrors({ email: res.error });
        }
      }
    } else if (step === 2 && validateStep2()) {
      const res = await verifyOtp(form.email, form.otp);
      if (res.success) {
        setStep(3);
      } else {
        setErrors({ otp: res.error });
      }
    }
  };

  const isAlreadyExistsError = (msg) => {
    if (!msg) return false;
    const lower = msg.toLowerCase();
    return lower.includes('already exists') || lower.includes('already registered');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep3()) return;

    const result = await register({
      mobileNumber: form.mobile,
      email: form.email,
      password: form.password,
      role: form.role,
      name: form.name,
      state: form.state === 'Other' ? form.otherState.trim() : form.state,
      district: form.district === 'Other' ? form.otherDistrict.trim() : form.district,
      taluka: form.taluka === 'Other' ? form.otherTaluka.trim() : form.taluka,
      village: form.village,
      companyName: form.companyName,
      buyerType: form.buyerType,
      tradeLicenseNo: form.tradeLicenseNo,
      businessAddress: form.businessAddress,
      pinCode: form.pinCode,
      societyRegNo: form.societyRegNo,
      gstNumber: form.gstNumber,
      industryType: form.industryType,
      societyType: form.societyType,
      establishmentYear: form.establishmentYear,
      designation: form.designation
    });

    if (result.success) {
      if (form.role === 'farmer') navigate('/farmer/dashboard');
      else if (form.role === 'buyer') navigate('/buyer/dashboard');
      else if (form.role === 'society') navigate('/society/dashboard');
      else if (form.role === 'industry') navigate('/industry/dashboard');
      else navigate('/login');
    } else if (isAlreadyExistsError(result.error)) {
      setAlreadyRegistered(result.error);
    } else {
      setErrors({ name: result.error });
    }
  };

  const stepLabels = ['Account Setup', 'Verify Email', 'Profile Setup'];

  return (
    <div className="auth-page">
      <Navbar />
      <div className="auth-container">
        <div className="auth-left">
          <div className="auth-left-content">
            <h1>Join<br /><span className="auth-brand">KrushiBazaar</span></h1>
            <p>Create your account and start connecting with thousands of farmers and buyers across India.</p>
            <div className="auth-features-list">
              <div className="auth-feature-item">✅ Free Registration</div>
              <div className="auth-feature-item">🔒 Secure & Verified</div>
              <div className="auth-feature-item">✉️ Email Verification</div>
              <div className="auth-feature-item">🚀 Start in 2 Minutes</div>
            </div>
          </div>
        </div>
        <div className="auth-right">
          <div className="auth-form-card">
            <h2 className="auth-form-title">Create Your Account</h2>

            {/* Stepper */}
            <div className="stepper">
              {stepLabels.map((label, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center' }}>
                  <div className={`step ${step > i + 1 ? 'completed' : step === i + 1 ? 'active' : 'inactive'}`}>
                    <span className="step-number">
                      {step > i + 1 ? '✓' : i + 1}
                    </span>
                    <span className="step-label">{label}</span>
                  </div>
                  {i < 2 && <div className={`step-line ${step > i + 1 ? 'completed' : ''}`} />}
                </div>
              ))}
            </div>

            <form onSubmit={handleSubmit}>
              {/* Step 1: Account */}
              {step === 1 && (
                <div className="animate-fade-in">
                  <div className="form-group">
                    <label className="form-label">I am a</label>
                    <div className="tabs" style={{ marginBottom: 'var(--space-4)' }}>
                      <button type="button" className={`tab ${form.role === 'farmer' ? 'active' : ''}`} onClick={() => setForm({ ...form, role: 'farmer' })}>
                        🌾 Farmer
                      </button>
                      <button type="button" className={`tab ${form.role === 'buyer' ? 'active' : ''}`} onClick={() => setForm({ ...form, role: 'buyer' })}>
                        🛒 Buyer
                      </button>
                      <button type="button" className={`tab ${form.role === 'society' ? 'active' : ''}`} onClick={() => setForm({ ...form, role: 'society' })}>
                        🏢 Society
                      </button>
                    </div>
                  </div>

                  <div className="form-row-2col">
                    <div className="form-group">
                      <label className="form-label">Mobile Number</label>
                      <div className="input-with-prefix">
                        <span className="input-prefix">+91</span>
                        <input type="tel" name="mobile" className={`form-input ${errors.mobile ? 'input-error' : ''}`} placeholder="Enter 10-digit mobile" value={form.mobile} onChange={handleChange} maxLength={10} />
                      </div>
                      {errors.mobile && <span className="form-error">{errors.mobile}</span>}
                    </div>

                    <div className="form-group">
                      <label className="form-label">Email Address</label>
                      <input type="email" name="email" className={`form-input ${errors.email ? 'input-error' : ''}`} placeholder="Enter your email" value={form.email} onChange={handleChange} />
                      {errors.email && <span className="form-error">{errors.email}</span>}
                    </div>
                  </div>

                  <div className="form-row-2col">
                    <div className="form-group">
                      <label className="form-label">Password</label>
                      <div style={{ position: 'relative' }}>
                        <input type={showPassword ? 'text' : 'password'} name="password" className={`form-input ${errors.password ? 'input-error' : ''}`} placeholder="Min 6 characters" value={form.password} onChange={handleChange} style={{ paddingRight: '40px' }} />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: '#6b7280', padding: 0 }}>
                          {showPassword ? '👁️' : '🙈'}
                        </button>
                      </div>
                      {errors.password && <span className="form-error">{errors.password}</span>}
                    </div>

                    <div className="form-group">
                      <label className="form-label">Confirm Password</label>
                      <div style={{ position: 'relative' }}>
                        <input type={showConfirmPassword ? 'text' : 'password'} name="confirmPassword" className={`form-input ${errors.confirmPassword ? 'input-error' : ''}`} placeholder="Re-enter password" value={form.confirmPassword} onChange={handleChange} style={{ paddingRight: '40px' }} />
                        <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: '#6b7280', padding: 0 }}>
                          {showConfirmPassword ? '👁️' : '🙈'}
                        </button>
                      </div>
                      {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
                    </div>
                  </div>

                  <button type="button" className="btn btn-primary btn-lg auth-submit-btn" onClick={handleNext} disabled={loading}>
                    {loading ? (
                      <><span className="spinner spinner-sm" /> Sending...</>
                    ) : (
                      'Continue →'
                    )}
                  </button>
                </div>
              )}

              {/* Step 2: OTP */}
              {step === 2 && (
                <div className="animate-fade-in">
                  <div className="otp-sent-info">
                    <div className="otp-icon">✉️</div>
                    <p>We've sent a 6-digit OTP to <strong>{form.email}</strong></p>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Enter OTP</label>
                    <input
                      type="text"
                      name="otp"
                      className={`form-input otp-input ${errors.otp ? 'input-error' : ''}`}
                      placeholder="● ● ● ● ● ●"
                      value={form.otp}
                      onChange={handleChange}
                      maxLength={6}
                      style={{ textAlign: 'center', letterSpacing: '8px', fontSize: '1.3rem' }}
                    />
                    {errors.otp && <span className="form-error">{errors.otp}</span>}
                    <p className="form-hint" style={{ textAlign: 'center', marginTop: 'var(--space-3)' }}>
                      Didn't receive?{' '}
                      <button
                        type="button"
                        className="form-link"
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: resendCooldown > 0 ? 'not-allowed' : 'pointer',
                          opacity: resendCooldown > 0 ? 0.5 : 1,
                        }}
                        onClick={handleResendOtp}
                        disabled={resendCooldown > 0}
                      >
                        {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                      </button>
                    </p>
                  </div>

                  <div className="form-row-between">
                    <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>← Back</button>
                    <button type="button" className="btn btn-primary btn-lg" onClick={handleNext} disabled={loading} style={{ flex: 1, marginLeft: 'var(--space-3)' }}>
                      {loading ? (
                        <><span className="spinner spinner-sm" /> Verifying...</>
                      ) : (
                        'Verify OTP →'
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Profile */}
              {step === 3 && (
                <div className="animate-fade-in">
                  {form.role !== 'society' && (
                    <div className="form-group">
                      <label className="form-label">
                        {form.role === 'industry' ? 'Company Name' : 'Full Name'}
                      </label>
                      <input
                        type="text"
                        name="name"
                        className={`form-input ${errors.name ? 'input-error' : ''}`}
                        placeholder={`Enter your ${form.role === 'industry' ? 'company name' : 'full name'}`}
                        value={form.name}
                        onChange={handleChange}
                      />
                      {errors.name && <span className="form-error">{errors.name}</span>}
                    </div>
                  )}

                  {form.role === 'society' && (
                    <>
                      <h3 style={{ marginBottom: 'var(--space-3)', fontSize: '1.2rem', color: 'var(--primary-dark)' }}>Society Details</h3>
                      
                      <div className="form-group">
                        <label className="form-label">Society Name *</label>
                        <input type="text" name="companyName" className={`form-input ${errors.companyName ? 'input-error' : ''}`} placeholder="Enter your society name" value={form.companyName} onChange={handleChange} />
                        {errors.companyName && <span className="form-error">{errors.companyName}</span>}
                      </div>

                      <div className="form-group">
                        <label className="form-label">Society Registration No. *</label>
                        <input type="text" name="societyRegNo" className={`form-input ${errors.societyRegNo ? 'input-error' : ''}`} placeholder="Enter registration number" value={form.societyRegNo} onChange={handleChange} />
                        {errors.societyRegNo && <span className="form-error">{errors.societyRegNo}</span>}
                      </div>

                      <div className="form-group">
                        <label className="form-label">Society Type *</label>
                        <select name="societyType" className="form-select" value={form.societyType} onChange={handleChange}>
                          <option value="Agricultural Cooperative">Agricultural Cooperative</option>
                          <option value="APMC">APMC</option>
                          <option value="Farmer Cooperative">Farmer Cooperative</option>
                        </select>
                      </div>

                      <div className="form-row-2col">
                        <div className="form-group">
                          <label className="form-label">License No *</label>
                          <input type="text" name="tradeLicenseNo" className={`form-input ${errors.tradeLicenseNo ? 'input-error' : ''}`} placeholder="Enter license number" value={form.tradeLicenseNo} onChange={handleChange} />
                          {errors.tradeLicenseNo && <span className="form-error">{errors.tradeLicenseNo}</span>}
                        </div>
                        <div className="form-group">
                          <label className="form-label">Year of Establishment</label>
                          <input type="text" name="establishmentYear" className="form-input" placeholder="YYYY" value={form.establishmentYear} onChange={handleChange} />
                        </div>
                      </div>

                      <h3 style={{ marginTop: 'var(--space-5)', marginBottom: 'var(--space-3)', fontSize: '1.2rem', color: 'var(--primary-dark)' }}>Authorized Person</h3>

                      <div className="form-group">
                        <label className="form-label">Authorized Person Name *</label>
                        <input type="text" name="name" className={`form-input ${errors.name ? 'input-error' : ''}`} placeholder="Enter full name" value={form.name} onChange={handleChange} />
                        {errors.name && <span className="form-error">{errors.name}</span>}
                      </div>

                      <div className="form-group">
                        <label className="form-label">Designation *</label>
                        <select name="designation" className="form-select" value={form.designation} onChange={handleChange}>
                          <option value="Manager">Manager</option>
                          <option value="Secretary">Secretary</option>
                          <option value="Chairman">Chairman</option>
                        </select>
                      </div>

                      <div className="form-row-2col">
                        <div className="form-group">
                          <label className="form-label">Mobile Number *</label>
                          <input type="text" className="form-input" value={form.mobile} disabled />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Email Address *</label>
                          <input type="text" className="form-input" value={form.email} disabled />
                        </div>
                      </div>

                      <h3 style={{ marginTop: 'var(--space-5)', marginBottom: 'var(--space-3)', fontSize: '1.2rem', color: 'var(--primary-dark)' }}>Society Location</h3>

                      <div className="form-group">
                        <label className="form-label">Complete Address *</label>
                        <input type="text" name="businessAddress" className={`form-input ${errors.businessAddress ? 'input-error' : ''}`} placeholder="Enter society address" value={form.businessAddress} onChange={handleChange} />
                        {errors.businessAddress && <span className="form-error">{errors.businessAddress}</span>}
                      </div>
                    </>
                  )}

                  {form.role === 'buyer' && (
                    <>
                      <div className="form-group">
                        <label className="form-label">Company / Business Name</label>
                        <input type="text" name="companyName" className={`form-input ${errors.companyName ? 'input-error' : ''}`} placeholder="e.g., Suresh Traders" value={form.companyName} onChange={handleChange} />
                        {errors.companyName && <span className="form-error">{errors.companyName}</span>}
                      </div>

                      <div className="form-row-2col">
                        <div className="form-group">
                          <label className="form-label">GSTIN <span style={{ color: '#94a3b8', fontSize: '0.8rem', fontWeight: 'normal' }}>(Optional)</span></label>
                          <input type="text" name="gstNumber" className="form-input" placeholder="Enter GSTIN" value={form.gstNumber} onChange={handleChange} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Registration / License No. <span style={{ color: '#94a3b8', fontSize: '0.8rem', fontWeight: 'normal' }}>(Optional)</span></label>
                          <input type="text" name="tradeLicenseNo" className="form-input" placeholder="Enter registration number" value={form.tradeLicenseNo} onChange={handleChange} />
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Buyer Type</label>
                        <select name="buyerType" className="form-select" value={form.buyerType} onChange={handleChange}>
                          <option value="Agent">Agent</option>
                          <option value="Trader">Trader</option>
                          <option value="Wholesaler">Wholesaler</option>
                          <option value="Retailer">Retailer</option>
                          <option value="Individual">Individual</option>
                          <option value="Industry">Industry</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Business Address</label>
                        <input type="text" name="businessAddress" className={`form-input ${errors.businessAddress ? 'input-error' : ''}`} placeholder="Enter complete address" value={form.businessAddress} onChange={handleChange} />
                        {errors.businessAddress && <span className="form-error">{errors.businessAddress}</span>}
                      </div>
                    </>
                  )}




                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">State</label>
                      <select name="state" className={`form-select ${errors.state ? 'input-error' : ''}`} value={form.state} onChange={handleChange}>
                        <option value="">Select State</option>
                        {states.map(s => <option key={s} value={s}>{s}</option>)}
                        <option value="Other">Other (Specify)</option>
                      </select>
                      {form.state === 'Other' && (
                        <input type="text" name="otherState" className={`form-input ${errors.otherState ? 'input-error' : ''}`} style={{ marginTop: '8px' }} placeholder="Type your state" value={form.otherState} onChange={handleChange} />
                      )}
                      {errors.state && <span className="form-error">{errors.state}</span>}
                      {errors.otherState && <span className="form-error">{errors.otherState}</span>}
                    </div>
                    <div className="form-group">
                      <label className="form-label">District</label>
                      <select name="district" className={`form-select ${errors.district ? 'input-error' : ''}`} value={form.district} onChange={handleChange}>
                        <option value="">Select District</option>
                        {districts.map(d => <option key={d} value={d}>{d}</option>)}
                        <option value="Other">Other (Specify)</option>
                      </select>
                      {form.district === 'Other' && (
                        <input type="text" name="otherDistrict" className={`form-input ${errors.otherDistrict ? 'input-error' : ''}`} style={{ marginTop: '8px' }} placeholder="Type your district" value={form.otherDistrict} onChange={handleChange} />
                      )}
                      {errors.district && <span className="form-error">{errors.district}</span>}
                      {errors.otherDistrict && <span className="form-error">{errors.otherDistrict}</span>}
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Taluka</label>
                      <select name="taluka" className={`form-select ${errors.taluka ? 'input-error' : ''}`} value={form.taluka} onChange={handleChange}>
                        <option value="">Select Taluka</option>
                        {talukas.map(t => <option key={t} value={t}>{t}</option>)}
                        <option value="Other">Other (Specify)</option>
                      </select>
                      {form.taluka === 'Other' && (
                        <input type="text" name="otherTaluka" className={`form-input ${errors.otherTaluka ? 'input-error' : ''}`} style={{ marginTop: '8px' }} placeholder="Type your taluka" value={form.otherTaluka} onChange={handleChange} />
                      )}
                      {errors.taluka && <span className="form-error">{errors.taluka}</span>}
                      {errors.otherTaluka && <span className="form-error">{errors.otherTaluka}</span>}
                    </div>
                    {(form.role === 'farmer' || form.role === 'society') && (
                      <div className="form-group">
                        <label className="form-label">{form.role === 'society' ? 'Village / City *' : 'Village'}</label>
                        <input type="text" name="village" className={`form-input ${errors.village ? 'input-error' : ''}`} placeholder={`Enter ${form.role === 'society' ? 'village or city' : 'village name'}`} value={form.village} onChange={handleChange} />
                        {errors.village && <span className="form-error">{errors.village}</span>}
                      </div>
                    )}
                    {form.role === 'buyer' && (
                      <div className="form-group">
                        <label className="form-label">PIN Code *</label>
                        <input type="text" name="pinCode" className={`form-input ${errors.pinCode ? 'input-error' : ''}`} placeholder="Enter PIN Code" value={form.pinCode} onChange={handleChange} />
                        {errors.pinCode && <span className="form-error">{errors.pinCode}</span>}
                      </div>
                    )}
                  </div>
                  
                  {form.role === 'society' && (
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">PIN Code *</label>
                        <input type="text" name="pinCode" className={`form-input ${errors.pinCode ? 'input-error' : ''}`} placeholder="Enter PIN Code" value={form.pinCode} onChange={handleChange} />
                        {errors.pinCode && <span className="form-error">{errors.pinCode}</span>}
                      </div>
                      <div className="form-group"></div>
                    </div>
                  )}

                  <div className="form-row-between" style={{ marginTop: 'var(--space-4)' }}>
                    <button type="button" className="btn btn-ghost" onClick={() => setStep(2)}>← Back</button>
                    <button
                      type="submit"
                      className="btn btn-primary btn-lg"
                      disabled={loading}
                      style={{ flex: 1, marginLeft: 'var(--space-3)' }}
                    >
                      {loading ? (
                        <><span className="spinner spinner-sm" /> Creating Account...</>
                      ) : (
                        'Create Account ✓'
                      )}
                    </button>
                  </div>
                </div>
              )}
            </form>

            <p className="auth-switch">
              Already have an account? <Link to="/login" className="form-link">Login here</Link>
            </p>
          </div>
        </div>
      </div>

      {/* Already Registered Popup */}
      {alreadyRegistered && createPortal(
        <div className="modal-overlay" onClick={() => setAlreadyRegistered(null)}>
          <div className="modal-content animate-fade-in" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px', textAlign: 'center', padding: '30px 20px' }}>
            <div style={{ fontSize: '3.5rem', marginBottom: '15px' }}>👋</div>
            <h3 style={{ color: 'var(--primary-dark)', marginBottom: '10px', fontSize: '24px' }}>Welcome Back!</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '10px', fontSize: '16px', lineHeight: '1.5' }}>
              You are already registered on KrushiBazaar.
            </p>

            <button
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginBottom: '10px', padding: '12px', fontSize: '16px' }}
              onClick={() => navigate('/login')}
            >
              Go to Login →
            </button>
            <button
              className="btn btn-outline"
              style={{ width: '100%', padding: '12px', fontSize: '16px' }}
              onClick={() => setAlreadyRegistered(null)}
            >
              Try Different Email
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
