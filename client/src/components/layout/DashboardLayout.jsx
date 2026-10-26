import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import Navbar from '../common/Navbar';
import AnnouncementsBanner from './AnnouncementsBanner';
import Toast from '../common/Toast';
import './DashboardLayout.css';
import { useState, useEffect, useRef } from 'react';
import LanguageSwitcher from '../common/LanguageSwitcher';

const farmerMenuItems = [
  { path: '/farmer/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/farmer/my-listings', icon: '🌾', label: 'My Listings' },
  { path: '/farmer/create-listing', icon: '➕', label: 'Add Crop' },
  { path: '/farmer/market-prices', icon: '📊', label: 'Market Prices' },
  { path: '/farmer/schemes', icon: '🏛️', label: 'Govt Schemes' },
  { path: '/farmer/offers', icon: '💰', label: 'Offers & Deals' },
  { path: '/farmer/messages', icon: '💬', label: 'Messages' },
  { path: '/farmer/transactions', icon: '💳', label: 'Transactions' },
  { path: '/farmer/analytics', icon: '📈', label: 'Analytics' },
];

const buyerMenuItems = [
  { path: '/buyer/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/buyer/marketplace', icon: '🛒', label: 'Marketplace' },
  { path: '/buyer/orders', icon: '📦', label: 'My Orders' },
  { path: '/buyer/saved', icon: '♡', label: 'Saved Listings' },
  { path: '/buyer/messages', icon: '💬', label: 'Messages' },
  { path: '/buyer/payments-delivery', icon: '🚚', label: 'Payments & Delivery' },
  { path: '/buyer/transactions', icon: '💳', label: 'Transactions' },
  { path: '/buyer/analytics', icon: '📈', label: 'Analytics' },
];

const adminMenuItems = [
  { path: '/admin/dashboard', icon: '🛡️', label: 'System Health' },
  { path: '/admin/users', icon: '👥', label: 'User Management' },
  { path: '/admin/announcements', icon: '📢', label: 'Broadcasts' },
  { path: '/admin/listings', icon: '🌾', label: 'Moderation Desk' },
  { path: '/admin/schemes', icon: '🏛️', label: 'Govt Schemes' },
  { path: '/admin/disputes', icon: '⚖️', label: 'Dispute Resolution' },
  { path: '/admin/appeals', icon: '📥', label: 'Appeals' },
  { path: '/admin/tickets', icon: '🎫', label: 'Support Tickets' },
];

const societyMenuItems = [
  { path: '/society/dashboard/overview', icon: '📈', label: 'Overview Dashboard' },
  { path: '/society/dashboard/analytics', icon: '📊', label: 'Society Analytics' },
  // Temporarily hidden as requested (will be unhidden for future release):
  // { path: '/society/dashboard/market_intel', icon: '📉', label: 'Market Intelligence' },
  { path: '/society/messages', icon: '💬', label: 'Messages' },
  {
    type: 'group',
    label: 'Pipeline & Process',
    items: [
      { path: '/society/dashboard/hub', icon: '📥', label: 'Procurement Hub' },
      { path: '/society/dashboard/reception', icon: '🚚', label: 'Crop Reception' },
      { path: '/society/dashboard/inspect', icon: '🔍', label: 'Inspection Desk' },
      { path: '/society/dashboard/grade', icon: '⭐', label: 'Grading & Pricing' },
    ]
  },
  { path: '/society/dashboard/market', icon: '🌐', label: 'Marketplace' },
  { path: '/society/dashboard/orders', icon: '🛒', label: 'Buyer Orders' },
  { path: '/society/payments-delivery', icon: '🚚', label: 'Payments & Delivery' },
  // Temporarily hidden as requested (will be unhidden for future release):
  // {
  //   type: 'group',
  //   label: 'Partner Management',
  //   items: [
  //     { path: '/society/dashboard/crm', icon: '🧑‍🌾', label: 'Farmer CRM' },
  //     { path: '/society/dashboard/contracts', icon: '🤝', label: 'Contract Farming' },
  //   ]
  // },
  // {
  //   type: 'group',
  //   label: 'Advanced Operations',
  //   items: [
  //     { path: '/society/dashboard/inventory-tracker', icon: '⏳', label: 'Shelf-Life Tracker' },
  //     { path: '/society/dashboard/qc-lab', icon: '🧪', label: 'Smart QC Lab' },
  //   ]
  // }
];

const industryMenuItems = [
  { path: '/industry/dashboard', icon: '🏭', label: 'Industry Hub' },
  { path: '/industry/messages', icon: '💬', label: 'Messages' },
];

export default function DashboardLayout() {
  const { user, logout, socket } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Notification State
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const notificationRef = useRef(null);

  // User Dropdown State
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const userDropdownRef = useRef(null);

  useEffect(() => {
    fetchNotifications();

    // Close dropdowns on outside click
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target)) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notif) => {
      setNotifications(prev => {
        const existingIdx = prev.findIndex(n => n._id === notif._id);
        if (existingIdx >= 0) {
          const updated = [...prev];
          updated[existingIdx] = notif;
          // Sort so updated notification jumps to top
          return updated.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }
        return [notif, ...prev];
      });
      setToastMsg(notif.title);
    };

    socket.on('new notification', handleNewNotification);
    return () => {
      socket.off('new notification', handleNewNotification);
    };
  }, [socket]);

  const fetchNotifications = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      if (!token) return;
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/notifications`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(data);
    } catch (error) {
      console.error('Failed to fetch notifications', error);
    }
  };

  const markAsRead = async (id) => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/notifications/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    } catch (error) {
      console.error('Failed to mark notification as read', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/notifications/read-all`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications([]);
    } catch (error) {
      console.error('Failed to mark all as read', error);
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  let menuItems = [];
  if (user?.role === 'farmer') menuItems = farmerMenuItems;
  else if (user?.role === 'buyer') menuItems = buyerMenuItems;
  else if (user?.role === 'admin') menuItems = adminMenuItems;
  else if (user?.role === 'society') menuItems = societyMenuItems;
  else if (user?.role === 'industry') menuItems = industryMenuItems;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="dashboard-layout">
      {/* Mobile overlay */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <a href="/" className="sidebar-brand">
            <span className="brand-icon">🌾</span>
            <span className="sidebar-brand-text">Krushi<span style={{ color: 'var(--gold-400)' }}>Bazaar</span></span>
          </a>
          <button className="sidebar-close hide-desktop" onClick={() => setSidebarOpen(false)}>✕</button>
        </div>

        <div className="sidebar-user">
          {user?.profileImage ? (
            <img src={user.profileImage} alt="Profile" style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
          ) : (
            <div className="avatar-placeholder" style={{ background: 'var(--green-700)', color: '#fff' }}>
              {((user?.role === 'society' || user?.role === 'buyer' || user?.role === 'industry') && user?.companyName ? user.companyName : user?.name)?.[0]?.toUpperCase() || 'U'}
            </div>
          )}
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">{user?.krushiId || 'User'}</span>
            <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
              <span className={`sidebar-user-role badge ${user?.role === 'admin' ? 'badge-red' : 'badge-green'}`} style={{ fontSize: '0.7rem' }}>
                {user?.role === 'farmer' ? '🌾 Farmer' : user?.role === 'buyer' ? '🛒 Buyer' : user?.role === 'society' ? '🏢 Society' : user?.role === 'industry' ? '🏭 Industry' : '🛡️ Admin'}
              </span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item, index) => {
            if (item.type === 'group') {
              return (
                <div key={`group-${index}`} className="sidebar-group">
                  <div className="sidebar-group-label">{item.label}</div>
                  {item.items.map(subItem => (
                    <NavLink
                      key={subItem.path}
                      to={subItem.path}
                      className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <span className="sidebar-link-icon">{subItem.icon}</span>
                      <span className="sidebar-link-label">{subItem.label}</span>
                    </NavLink>
                  ))}
                </div>
              );
            }
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <span className="sidebar-link-icon">{item.icon}</span>
                <span className="sidebar-link-label">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Main content */}
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <button className="topbar-menu-btn hide-desktop" onClick={() => setSidebarOpen(true)}>
            ☰
          </button>
          <div className="topbar-left">
            <h1 className="topbar-title" id="page-title"></h1>
          </div>
          <div className="topbar-right">
            <LanguageSwitcher />
            <div className="notification-wrapper" ref={notificationRef} style={{ position: 'relative' }}>
              <button
                className="btn-icon topbar-icon"
                title="Notifications"
                onClick={() => setShowNotifications(!showNotifications)}
              >
                🔔
                {unreadCount > 0 && <span className="notification-dot" style={{ position: 'absolute', top: 5, right: 5, width: 8, height: 8, background: 'var(--error)', borderRadius: '50%' }} />}
              </button>

              {showNotifications && (
                <div className="notification-dropdown card" style={{ position: 'absolute', top: '100%', right: 0, width: '320px', zIndex: 100, padding: 0, maxHeight: '400px', overflowY: 'auto' }}>
                  <div style={{ padding: 'var(--space-3)', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ margin: 0 }}>Notifications</h4>
                    {unreadCount > 0 && (
                      <button className="btn-ghost" style={{ fontSize: '0.8rem', padding: 0, color: 'var(--primary-color)' }} onClick={markAllAsRead}>
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="notification-list">
                    {notifications.length > 0 ? (
                      notifications.map(n => (
                        <div key={n._id} style={{ padding: 'var(--space-3)', borderBottom: '1px solid var(--border-color)', background: n.isRead ? 'transparent' : 'var(--bg-light)', cursor: 'pointer' }} onClick={() => !n.isRead && markAsRead(n._id)}>
                          <div style={{ fontWeight: n.isRead ? 400 : 600, fontSize: '0.9rem', marginBottom: '4px' }}>{n.title}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{n.message}</div>
                        </div>
                      ))
                    ) : (
                      <div style={{ padding: 'var(--space-4)', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        No notifications yet.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="topbar-user hide-mobile" ref={userDropdownRef} style={{ position: 'relative' }}>
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', padding: '4px 8px', borderRadius: 'var(--radius-md)' }}
                className="user-dropdown-btn"
              >
                {user?.profileImage ? (
                  <img src={user.profileImage} alt="Profile" className="avatar-sm" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
                ) : (
                  <div className="avatar-placeholder avatar-sm" style={{ background: 'var(--green-100)', color: 'var(--green-800)' }}>
                    {((user?.role === 'society' || user?.role === 'buyer' || user?.role === 'industry') && user?.companyName ? user.companyName : user?.name)?.[0]?.toUpperCase() || 'U'}
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '150px' }}>
                    {(user?.role === 'society' || user?.role === 'buyer' || user?.role === 'industry') && user?.companyName ? user.companyName : user?.name}
                  </span>
                  {user?.krushiId && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>ID: {user.krushiId}</span>
                  )}
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}></span>
              </button>

              {showUserDropdown && (
                <div className="card" style={{ position: 'absolute', top: '100%', right: 0, width: '180px', zIndex: 100, padding: 'var(--space-2) 0', marginTop: '10px' }}>
                  <button className="btn-ghost" style={{ width: '100%', textAlign: 'left', padding: '6px 16px', borderRadius: 0, color: 'var(--text-primary)', fontSize: '0.9rem' }} onClick={() => { setShowUserDropdown(false); navigate(`/${user?.role}/profile`); }}>
                    👤 Profile
                  </button>
                  <button className="btn-ghost" style={{ width: '100%', textAlign: 'left', padding: '6px 16px', borderRadius: 0, color: 'var(--text-primary)', fontSize: '0.9rem' }} onClick={() => { setShowUserDropdown(false); navigate(`/${user?.role}/settings`); }}>
                    ⚙️ Settings
                  </button>
                  <button className="btn-ghost" style={{ width: '100%', textAlign: 'left', padding: '6px 16px', borderRadius: 0, color: 'var(--text-primary)', fontSize: '0.9rem' }} onClick={() => { setShowUserDropdown(false); navigate(`/${user?.role}/support`); }}>
                    ❓ Help & Support
                  </button>
                  <div style={{ borderTop: '1px solid var(--border-color)', margin: 'var(--space-2) 0' }}></div>
                  <button className="btn-ghost" style={{ width: '100%', textAlign: 'left', padding: '6px 16px', borderRadius: 0, color: 'var(--error)', fontSize: '0.9rem' }} onClick={handleLogout}>
                    🚪 Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <AnnouncementsBanner />
        <div className="dashboard-content">
          <Outlet />
        </div>
      </main>
      <Toast message={toastMsg} onClose={() => setToastMsg('')} type="info" />
    </div>
  );
}
