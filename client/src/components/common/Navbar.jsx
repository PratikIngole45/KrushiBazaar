import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useState } from 'react';
import LanguageSwitcher from './LanguageSwitcher';
import './Navbar.css';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">🌾</span>
          <span className="brand-text">
            Krushi<span className="brand-highlight">Bazaar</span>
          </span>
        </Link>

        <button
          className="navbar-toggle"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          <span className={`toggle-bar ${mobileOpen ? 'open' : ''}`} />
          <span className={`toggle-bar ${mobileOpen ? 'open' : ''}`} />
          <span className={`toggle-bar ${mobileOpen ? 'open' : ''}`} />
        </button>

        <div className={`navbar-menu ${mobileOpen ? 'active' : ''}`}>
          {!isAuthenticated ? (
            <>
              <Link to="/market-prices" className="nav-link" onClick={() => setMobileOpen(false)}>
                Market Prices
              </Link>
              <LanguageSwitcher />
              <Link to="/login" className="nav-link" onClick={() => setMobileOpen(false)}>
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm nav-cta" onClick={() => setMobileOpen(false)}>
                Get Started
              </Link>
            </>
          ) : (
            <>
              <Link
                to={`/${user.role}/dashboard`}
                className="nav-link"
                onClick={() => setMobileOpen(false)}
              >
                Dashboard
              </Link>
              {user.role === 'farmer' && (
                <Link to="/farmer/market-prices" className="nav-link" onClick={() => setMobileOpen(false)}>
                  Market Prices
                </Link>
              )}
              <LanguageSwitcher />
              <div className="nav-user-section">
                <div className="nav-user-info">
                  <div className="avatar-placeholder avatar-sm">
                    {user.name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <span className="nav-user-name">{user.name}</span>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
