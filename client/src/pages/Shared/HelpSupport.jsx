import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Toast from '../../components/common/Toast';

export default function HelpSupport() {
  const navigate = useNavigate();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);
  const [toastType, setToastType] = useState('success');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSupportSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/support`, { subject, message }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSubject('');
      setMessage('');
      setToastType('success');
      setToastMsg('Your support ticket has been sent to the Admin!');
      setIsSubmitted(true);
    } catch (err) {
      console.error(err);
      setToastType('error');
      setToastMsg('Failed to send message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ padding: 'var(--space-6)', maxWidth: '800px', margin: '0 auto' }}>
      <Toast message={toastMsg} type={toastType} onClose={() => setToastMsg(null)} />
      
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: 'var(--space-2)' }}>Help & Support</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Get assistance or report an issue with KrushiBazaar.</p>
        </div>
        <button className="btn btn-outline" onClick={() => navigate(-1)}>
          ← Back
        </button>
      </div>

      <div className="card" style={{ padding: 'var(--space-8)' }}>
        <h3 style={{ fontSize: '1.25rem', marginBottom: 'var(--space-4)', borderBottom: '1px solid var(--border-color)', paddingBottom: 'var(--space-3)' }}>
          Frequently Asked Questions
        </h3>
        
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <h4 style={{ margin: '0 0 var(--space-1) 0', fontSize: '1rem' }}>How do I change my Krushi ID?</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              For security reasons, your Krushi ID cannot be changed once your account is created.
            </p>
          </div>
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <h4 style={{ margin: '0 0 var(--space-1) 0', fontSize: '1rem' }}>How do I report a fraudulent buyer or farmer?</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              You can contact our support team directly using the form below. Please include the Krushi ID of the user in question.
            </p>
          </div>
        </div>

        <h3 style={{ fontSize: '1.25rem', marginBottom: 'var(--space-4)', borderBottom: '1px solid var(--border-color)', paddingBottom: 'var(--space-3)', marginTop: 'var(--space-8)' }}>
          Contact Support
        </h3>

        {isSubmitted ? (
          <div style={{ textAlign: 'center', padding: 'var(--space-6) 0', animation: 'fadeIn 0.5s ease-in' }}>
            <div style={{ fontSize: '3rem', marginBottom: 'var(--space-4)' }}>✅</div>
            <h2 style={{ marginBottom: 'var(--space-2)' }}>Ticket Submitted Successfully!</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-6)' }}>Our admin team has received your message and will review it shortly.</p>
            <button className="btn btn-primary" onClick={() => navigate(-1)}>
              ← Back to Dashboard
            </button>
          </div>
        ) : (
          <form onSubmit={handleSupportSubmit}>
            <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
              <label className="form-label">Subject</label>
              <input type="text" className="form-input" required placeholder="Brief description of your issue" value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>
            
            <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
              <label className="form-label">Message</label>
              <textarea className="form-input" required rows="5" placeholder="Please describe your issue in detail..." value={message} onChange={(e) => setMessage(e.target.value)}></textarea>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Sending...' : 'Send Message'}
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
}
