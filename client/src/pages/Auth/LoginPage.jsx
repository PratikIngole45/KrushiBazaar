import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../../components/common/Navbar';
import './AuthPages.css';

export default function LoginPage() {
  const [activeTab, setActiveTab] = useState('farmer');
  const [form, setForm] = useState({ loginId: '', password: '' });
  const [errors, setErrors] = useState({});
  const { login, loading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  // Forgot Password State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState(1);
  const [forgotForm, setForgotForm] = useState({ email: '', otp: '', newPassword: '', confirmPassword: '' });
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(false);

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotLoading(true);

    try {
      if (forgotStep === 1) {
        if (!/^\S+@\S+\.\S+$/.test(forgotForm.email)) throw new Error('Enter a valid email address');

        // Send OTP to email via backend
        await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/forgot-password`, { email: forgotForm.email });

        setForgotStep(2);
      } else if (forgotStep === 2) {
        if (forgotForm.otp.length !== 6) throw new Error('Enter valid 6-digit OTP');

        // Verify OTP via backend
        await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/verify-reset-otp`, {
          email: forgotForm.email,
          otp: forgotForm.otp
        });

        setForgotStep(3);
      } else if (forgotStep === 3) {
        if (forgotForm.newPassword.length < 6) throw new Error('Password must be at least 6 characters');
        if (forgotForm.newPassword !== forgotForm.confirmPassword) throw new Error('Passwords do not match');

        await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/reset-password`, {
          email: forgotForm.email,
          otp: forgotForm.otp,
          newPassword: forgotForm.newPassword
        });

        // We need to find the user's mobile number to auto-login
        // For now, ask them to log in manually
        setForgotSuccess(true);
        setTimeout(() => {
          setShowForgotModal(false);
          setForgotSuccess(false);
          setForgotStep(1);
        }, 2000);
      }
    } catch (err) {
      setForgotError(err.response?.data?.message || err.message || 'Something went wrong');
    } finally {
      setForgotLoading(false);
    }
  };

  // Appeal Modal State
  const [showAppealModal, setShowAppealModal] = useState(false);
  const [appealMessage, setAppealMessage] = useState('');
  const [appealStatus, setAppealStatus] = useState(null);

  const handleAppealSubmit = async (e) => {
    e.preventDefault();
    if (!appealMessage.trim()) return;
    try {
      setAppealStatus(null);
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/appeals`, {
        mobileNumber: form.mobile,
        message: appealMessage
      });
      setAppealStatus({ type: 'success', text: res.data.message });
      setAppealMessage('');
      setTimeout(() => setShowAppealModal(false), 3000);
    } catch (err) {
      setAppealStatus({ type: 'error', text: err.response?.data?.message || 'Failed to submit appeal' });
    }
  };

  const validate = () => {
    const err = {};
    const isEmail = /^\S+@\S+\.\S+$/.test(form.loginId);
    const isMobile = /^[6-9]\d{9}$/.test(form.loginId);
    if (!form.loginId || (!isEmail && !isMobile)) {
      err.loginId = 'Enter a valid email or 10-digit mobile number';
    }
    if (!form.password || form.password.length < 6) err.password = 'Password must be at least 6 characters';
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const result = await login(form.loginId, form.password);
    if (result.success) {
      if (activeTab === 'farmer') navigate('/farmer/dashboard');
      else if (activeTab === 'society') navigate('/society/dashboard');
      else if (activeTab === 'industry') navigate('/industry/dashboard');
      else navigate('/buyer/dashboard');
    } else {
      setErrors({ general: 'Email, mobile number, or password is wrong.' });
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
  };

  return (
    <div className="auth-page">
      <Navbar />
      <div className="auth-container">
        <div className="auth-left">
          <div className="auth-left-content">
            <h1>Welcome Back to<br /><span className="auth-brand">KrushiBazaar</span></h1>
            <p>Login to access real-time market prices, manage bulk contracts, and connect with verified stakeholders across the agricultural ecosystem.</p>
            <div className="auth-features-list">
              <div className="auth-feature-item">🌾 Discover & List Fresh Crops</div>
              <div className="auth-feature-item">🤝 Connect with Farmers & Buyers</div>
              <div className="auth-feature-item">🏭 Negotiate Bulk Contracts</div>
              <div className="auth-feature-item">💰 Secure Token Payments</div>
            </div>
          </div>
        </div>
        <div className="auth-right animate-fade-in">
          <div className="auth-form-card login-card">
            <h2 className="auth-form-title">Login to Your Account</h2>
            <p className="auth-form-subtitle">Choose your role and enter your credentials</p>

            <div className="tabs" style={{ marginBottom: 'var(--space-6)' }}>
              <button
                className={`tab ${activeTab === 'farmer' ? 'active' : ''}`}
                onClick={() => setActiveTab('farmer')}
              >
                🌾 Farmer
              </button>
              <button
                className={`tab ${activeTab === 'society' ? 'active' : ''}`}
                onClick={() => setActiveTab('society')}
              >
                🤝 Society
              </button>
              <button
                className={`tab ${activeTab === 'industry' ? 'active' : ''}`}
                onClick={() => setActiveTab('industry')}
              >
                🏭 Industry
              </button>
              <button
                className={`tab ${activeTab === 'buyer' ? 'active' : ''}`}
                onClick={() => setActiveTab('buyer')}
              >
                🛒 Buyer
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Email or Mobile Number</label>
                <div className="input-with-prefix">
                  <span className="input-prefix">👤</span>
                  <input
                    type="text"
                    name="loginId"
                    className={`form-input ${errors.loginId ? 'input-error' : ''}`}
                    placeholder="Enter email or 10-digit mobile number"
                    value={form.loginId}
                    onChange={handleChange}
                  />
                </div>
                {errors.loginId && !errors.loginId.includes('suspended') && (
                  <span className="form-error">{errors.loginId}</span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    className={`form-input ${errors.password ? 'input-error' : ''}`}
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={handleChange}
                    style={{ paddingRight: '40px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: '#6b7280', padding: 0 }}
                  >
                    {showPassword ? '👁️' : '🙈'}
                  </button>
                </div>
                {errors.password && <span className="form-error">{errors.password}</span>}
              </div>

              <div className="form-row-between">
                <label className="checkbox-label">
                  <input type="checkbox" /> Remember me
                </label>
                <button type="button" className="form-link" onClick={() => setShowForgotModal(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>Forgot Password?</button>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg auth-submit-btn"
                disabled={loading}
              >
                {loading ? (
                  <><span className="spinner spinner-sm" /> Logging in...</>
                ) : (
                  `Login as ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}`
                )}
              </button>
            </form>

            <p className="auth-switch">
              Don't have an account?{' '}
              <Link to={`/register?role=${activeTab}`} className="form-link">Register here</Link>
            </p>
          </div>
        </div>
      </div>

      {errors.loginId && errors.loginId.includes('suspended') && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px', textAlign: 'center', padding: '30px 20px' }}>
            <div style={{ fontSize: '3rem', marginBottom: '15px' }}>🚫</div>
            <h2 style={{ color: 'var(--error)', marginBottom: '15px' }}>Account Suspended</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '25px', lineHeight: '1.5' }}>
              Your account has been suspended by an administrator. You cannot log in at this time.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button className="btn btn-outline" onClick={() => setErrors({})}>Close</button>
              <button className="btn btn-primary" onClick={() => {
                setErrors({});
                setShowAppealModal(true);
              }}>Appeal Suspension</button>
            </div>
          </div>
        </div>
      )}

      {errors.general && !errors.general.includes('suspended') && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px', textAlign: 'center', padding: '30px 20px', animation: 'fadeInUp 0.3s ease' }}>
            <div style={{ fontSize: '3.5rem', marginBottom: '15px' }}>⚠️</div>
            <h2 style={{ color: 'var(--error)', marginBottom: '10px', fontSize: '24px' }}>Login Failed</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '25px', fontSize: '16px', lineHeight: '1.5' }}>
              {errors.general}
            </p>
            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px', fontSize: '16px' }}
              onClick={() => setErrors({})}
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {showAppealModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h2>Submit Appeal</h2>
              <button className="close-btn" onClick={() => setShowAppealModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '15px', color: 'var(--text-secondary)' }}>
                If you believe your account was suspended in error, please explain your situation below. Our administrators will review your appeal.
              </p>
              {appealStatus && (
                <div style={{
                  marginBottom: '15px',
                  padding: '10px',
                  borderRadius: 'var(--radius-sm)',
                  background: appealStatus.type === 'success' ? 'var(--green-50)' : 'var(--red-50)',
                  color: appealStatus.type === 'success' ? 'var(--green-700)' : 'var(--error)',
                  border: `1px solid ${appealStatus.type === 'success' ? 'var(--green-200)' : 'var(--red-200)'}`
                }}>
                  {appealStatus.text}
                </div>
              )}
              <form onSubmit={handleAppealSubmit}>
                <div className="form-group">
                  <label className="form-label">Your Email or Mobile Number</label>
                  <input type="text" className="form-input" value={form.loginId} disabled />
                </div>
                <div className="form-group">
                  <label className="form-label">Appeal Message</label>
                  <textarea
                    className="form-input"
                    rows="4"
                    placeholder="Please explain why your account should be reactivated..."
                    value={appealMessage}
                    onChange={(e) => setAppealMessage(e.target.value)}
                    required
                  ></textarea>
                </div>
                <div style={{ marginTop: '20px', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-outline" onClick={() => setShowAppealModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={!appealMessage.trim()}>Submit Appeal</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="modal-overlay" onClick={() => setShowForgotModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h2>Reset Password</h2>
              <button className="btn-close" onClick={() => setShowForgotModal(false)}>×</button>
            </div>

            <div className="modal-body">
              {forgotSuccess ? (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
                  <h3 style={{ color: 'var(--green-700)', marginBottom: '12px' }}>Password Reset Successful!</h3>
                  <p style={{ color: 'var(--text-secondary)' }}>Please log in with your new password.</p>
                  <div style={{ marginTop: '20px' }}>
                    <span className="spinner" style={{ borderColor: 'var(--green-600) transparent var(--green-600) transparent' }}></span>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleForgotSubmit}>
                  {forgotStep === 1 && (
                    <>
                      <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
                        Enter your registered email address to receive an OTP.
                      </p>
                      <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input
                          type="email"
                          className="form-input"
                          value={forgotForm.email}
                          onChange={e => setForgotForm({ ...forgotForm, email: e.target.value })}
                          placeholder="yourname@gmail.com"
                          required
                        />
                      </div>
                    </>
                  )}

                  {forgotStep === 2 && (
                    <>
                      <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
                        Enter the 6-digit OTP sent to {forgotForm.email}.
                      </p>
                      <div className="form-group">
                        <label className="form-label">OTP</label>
                        <input
                          type="text"
                          className="form-input"
                          value={forgotForm.otp}
                          onChange={e => setForgotForm({ ...forgotForm, otp: e.target.value })}
                          placeholder="6-digit OTP"
                          maxLength={6}
                          required
                        />
                      </div>
                    </>
                  )}

                  {forgotStep === 3 && (
                    <>
                      <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
                        Create a new password for your account.
                      </p>
                      <div className="form-group">
                        <label className="form-label">New Password</label>
                        <input
                          type="password"
                          className="form-input"
                          value={forgotForm.newPassword}
                          onChange={e => setForgotForm({ ...forgotForm, newPassword: e.target.value })}
                          placeholder="At least 6 characters"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Confirm Password</label>
                        <input
                          type="password"
                          className="form-input"
                          value={forgotForm.confirmPassword}
                          onChange={e => setForgotForm({ ...forgotForm, confirmPassword: e.target.value })}
                          placeholder="Re-enter password"
                          required
                        />
                      </div>
                    </>
                  )}

                  {forgotError && <div className="form-error" style={{ marginBottom: '16px', display: 'block' }}>{forgotError}</div>}

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }} disabled={forgotLoading}>
                    {forgotLoading ? 'Processing...' :
                      forgotStep === 1 ? 'Send OTP' :
                        forgotStep === 2 ? 'Verify OTP' : 'Reset Password'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
