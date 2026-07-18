import React from 'react';
import Navbar from '../../components/common/Navbar';
import MarketPrices from '../Farmer/MarketPrices';
import '../LandingPage/LandingPage.css'; // For common styling like navbar offset

export default function PublicMarketPrices() {
  return (
    <div className="landing-page" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-secondary)' }}>
      <Navbar />
      <div className="container" style={{ flex: 1, padding: 'var(--space-6) var(--space-4)' }}>
        <MarketPrices />
      </div>
      
      {/* Basic Footer */}
      <footer className="footer" style={{ marginTop: 'auto' }}>
        <div className="container">
          <div className="footer-bottom" style={{ borderTop: 'none', paddingTop: 0 }}>
            <p>© {new Date().getFullYear()} KrushiBazaar. Made with ❤️ for Indian Farmers.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
