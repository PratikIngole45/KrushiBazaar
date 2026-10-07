import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './AnnouncementsBanner.css';

export default function AnnouncementsBanner() {
  const { isAuthenticated, user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      fetchAnnouncements();
    }
  }, [isAuthenticated]);

  const fetchAnnouncements = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/announcements`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Show only the most recent unread announcement, or all of them. For simplicity, just the top 1.
      if (res.data && res.data.length > 0) {
        setAnnouncements([res.data[0]]);
      }
    } catch (error) {
      console.error('Failed to fetch announcements', error);
    }
  };

  if (!visible || announcements.length === 0 || user?.role === 'admin') return null;

  const a = announcements[0];

  const getTheme = (type) => {
    switch (type) {
      case 'error': return { bg: '#fee2e2', color: '#991b1b', icon: '🚨' };
      case 'warning': return { bg: '#fef9c3', color: '#854d0e', icon: '⚠️' };
      case 'success': return { bg: '#dcfce7', color: '#166534', icon: '🎉' };
      default: return { bg: '#dbeafe', color: '#1e40af', icon: 'ℹ️' };
    }
  };

  const theme = getTheme(a.type);

  return (
    <div className="announcement-banner" style={{ backgroundColor: theme.bg, color: theme.color }}>
      <div className="announcement-content">
        <span className="announcement-icon">{theme.icon}</span>
        <div className="announcement-text">
          <strong>{a.title}</strong> — {a.message}
        </div>
      </div>
      <button className="announcement-close" onClick={() => setVisible(false)} style={{ color: theme.color }}>
        ×
      </button>
    </div>
  );
}
