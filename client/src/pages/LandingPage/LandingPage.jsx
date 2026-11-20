import { Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { platformStats } from '../../data/mockData';
import { marketAPI } from '../../services/api';
import Navbar from '../../components/common/Navbar';
import './LandingPage.css';

function AnimatedCounter({ end, suffix = '', prefix = '' }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          let start = 0;
          const duration = 2000;
          const stepTime = 20;
          const steps = duration / stepTime;
          const increment = end / steps;

          const timer = setInterval(() => {
            start += increment;
            if (start >= end) {
              setCount(end);
              clearInterval(timer);
            } else {
              setCount(Math.floor(start));
            }
          }, stepTime);
        }
      },
      { threshold: 0.3 }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end]);

  const formatted = count >= 1000 ? `${(count / 1000).toFixed(count >= 10000 ? 1 : 1)}K` : count.toLocaleString('en-IN');

  return (
    <span ref={ref} className="counter-value">
      {prefix}{end >= 1000 ? formatted : count.toLocaleString('en-IN')}{suffix}
    </span>
  );
}

export default function LandingPage() {
  const [marketPrices, setMarketPrices] = useState([]);

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const prices = await marketAPI.getPrices();
        setMarketPrices(prices.slice(0, 3));
      } catch (error) {
        console.error("Failed to fetch market prices", error);
      }
    };
    fetchPrices();
  }, []);

  return (
    <div className="landing-page">
      <Navbar />

      {/* Hero */}
      <section className="hero">
        <div className="hero-bg-shapes">
          <div className="shape shape-1" />
          <div className="shape shape-2" />
          <div className="shape shape-3" />
        </div>
        <div className="container hero-content">
          <div className="hero-text animate-fade-in-up">
            <div className="hero-badge">
              <span className="badge badge-gold">🌾 India's Smart Agri Marketplace</span>
            </div>
            <h1 className="hero-title">
              The Complete <span className="hero-gradient-text">Agricultural</span> Ecosystem
            </h1>
            <p className="hero-subtitle">
              Connect Farmers, Cooperatives, Buyers, and Industries seamlessly.
              Discover real-time prices, negotiate fair deals, and manage bulk contracts with ease.
            </p>
            <div className="hero-cta-grid">
              <Link to="/register?role=farmer" className="btn btn-accent hero-cta-item" style={{ transform: 'scale(1.05)', boxShadow: '0 4px 15px rgba(255,152,0,0.4)' }}>
                <span className="cta-icon">👨‍🌾</span> I'm a Farmer
              </Link>
              <Link to="/register?role=society" className="btn btn-primary hero-cta-item">
                <span className="cta-icon">🤝</span> I'm a Society
              </Link>
              <Link to="/register?role=industry" className="btn btn-primary hero-cta-item">
                <span className="cta-icon">🏭</span> I'm an Industry
              </Link>
              <Link to="/register?role=buyer" className="btn btn-primary hero-cta-item">
                <span className="cta-icon">🛒</span> I'm a Buyer
              </Link>
            </div>
            <div className="hero-trust">
              <div className="trust-avatars">
                <div className="trust-avatar" style={{ background: '#4caf50' }}>R</div>
                <div className="trust-avatar" style={{ background: '#ff9800' }}>S</div>
                <div className="trust-avatar" style={{ background: '#426447ff' }}>A</div>
                <div className="trust-avatar" style={{ background: '#9c27b0' }}>M</div>
              </div>
              <p className="trust-text">
                <strong>12,500+</strong> farmers already earning better prices
              </p>
            </div>
          </div>
          <div className="hero-visual animate-fade-in-up stagger-2">
            <div className="hero-card-stack">
              {marketPrices.length > 0 ? (
                marketPrices.map((price, index) => (
                  <div key={price._id || index} className={`hero-price-card card-dark-glass ${index > 0 ? `hpc-offset-${index}` : ''}`}>
                    <div className="hpc-header">
                      <span className="hpc-crop">{price.cropName}</span>
                      {price.trend === 'up' && <span className="badge badge-green">📈 +{price.priceChangePercent?.toFixed(1)}%</span>}
                      {price.trend === 'down' && <span className="badge badge-red">📉 {price.priceChangePercent?.toFixed(1)}%</span>}
                      {price.trend === 'stable' && <span className="badge badge-gray">➖ Stable</span>}
                    </div>
                    <div className="hpc-price">₹{price.modalPrice?.toLocaleString('en-IN') || price.avgPrice?.toLocaleString('en-IN')}<span>/Quintal</span></div>
                    <div className="hpc-market">{price.marketName}, {price.district}</div>
                  </div>
                ))
              ) : (
                <>
                  <div className="hero-price-card card-dark-glass">
                    <div className="hpc-header">
                      <span className="hpc-crop">🌻 Soyabean</span>
                      <span className="badge badge-green">📈 +2.3%</span>
                    </div>
                    <div className="hpc-price">₹5,350<span>/Quintal</span></div>
                    <div className="hpc-market">Akot APMC, Akola</div>
                  </div>
                  <div className="hero-price-card card-dark-glass hpc-offset-1">
                    <div className="hpc-header">
                      <span className="hpc-crop">🧶 Cotton</span>
                      <span className="badge badge-red">📉 -1.1%</span>
                    </div>
                    <div className="hpc-price">₹7,500<span>/Quintal</span></div>
                    <div className="hpc-market">Akola APMC</div>
                  </div>
                  <div className="hero-price-card card-dark-glass hpc-offset-2">
                    <div className="hpc-header">
                      <span className="hpc-crop">🧅 Onion</span>
                      <span className="badge badge-green">📈 +25%</span>
                    </div>
                    <div className="hpc-price">₹1,500<span>/Quintal</span></div>
                    <div className="hpc-market">Nashik APMC</div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="hero-wave">
          <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
            <path d="M0,64L48,58.7C96,53,192,43,288,48C384,53,480,75,576,80C672,85,768,75,864,64C960,53,1056,43,1152,42.7C1248,43,1344,53,1392,58.7L1440,64L1440,120L0,120Z" fill="var(--bg-primary)" />
          </svg>
        </div>
      </section>

      {/* Ecosystem Section */}
      <section id="ecosystem" className="section ecosystem-section bg-light">
        <div className="container">
          <h2 className="section-title">The KrushiBazaar Ecosystem</h2>
          <p className="section-subtitle">
            A comprehensive platform designed for every stakeholder in agriculture
          </p>
          <div className="features-grid">
            <div className="feature-card card animate-fade-in-up">
              <div className="feature-icon">👨‍🌾</div>
              <h3 className="feature-title">For Farmers</h3>
              <p className="feature-desc">List your crops, check real-time APMC prices, get AI advice, and sell directly to buyers or societies for better margins.</p>
            </div>
            <div className="feature-card card animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
              <div className="feature-icon">🤝</div>
              <h3 className="feature-title">For Societies</h3>
              <p className="feature-desc">FPOs and Cooperatives can manage their farmer members, aggregate crop yields, and negotiate lucrative bulk contracts with industries.</p>
            </div>
            <div className="feature-card card animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              <div className="feature-icon">🏭</div>
              <h3 className="feature-title">For Industries</h3>
              <p className="feature-desc">Processing plants and manufacturers can post bulk requirements, secure raw materials, and manage long-term contracts reliably.</p>
            </div>
            <div className="feature-card card animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
              <div className="feature-icon">🛒</div>
              <h3 className="feature-title">For Buyers</h3>
              <p className="feature-desc">Traders and individuals can browse fresh produce, negotiate directly with farmers, and ensure quality without middleman commissions.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="section how-it-works">
        <div className="container">
          <h2 className="section-title">How It Works</h2>
          <p className="section-subtitle">
            Three simple steps for seamless agricultural trading
          </p>
          <div className="steps-grid">
            <div className="step-card animate-fade-in-up stagger-1">
              <div className="step-icon-wrapper">
                <span className="step-icon">📝</span>
                <span className="step-count">1</span>
              </div>
              <h3>Register & Connect</h3>
              <p>Create your profile as a Farmer, Buyer, Industry, or Society. Verify your details instantly.</p>
            </div>
            <div className="step-connector">
              <svg width="60" height="24" viewBox="0 0 60 24"><path d="M0 12h50M44 4l8 8-8 8" stroke="var(--green-400)" strokeWidth="2" fill="none" /></svg>
            </div>
            <div className="step-card animate-fade-in-up stagger-2">
              <div className="step-icon-wrapper">
                <span className="step-icon">🤝</span>
                <span className="step-count">2</span>
              </div>
              <h3>Discover & Negotiate</h3>
              <p>Browse listings or post requirements. Chat directly to negotiate prices and terms.</p>
            </div>
            <div className="step-connector">
              <svg width="60" height="24" viewBox="0 0 60 24"><path d="M0 12h50M44 4l8 8-8 8" stroke="var(--green-400)" strokeWidth="2" fill="none" /></svg>
            </div>
            <div className="step-card animate-fade-in-up stagger-3">
              <div className="step-icon-wrapper">
                <span className="step-icon">💰</span>
                <span className="step-count">3</span>
              </div>
              <h3>Secure Trade</h3>
              <p>Finalize the deal, arrange logistics, and complete secure payments with zero middlemen fees.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="section features-section">
        <div className="container">
          <h2 className="section-title">Everything You Need</h2>
          <p className="section-subtitle">
            Powerful tools designed for Indian farmers and buyers
          </p>
          <div className="features-grid">
            {[
              { icon: '📊', title: 'Real-Time APMC Prices', desc: 'Live crop prices from mandis across Maharashtra and India. Compare prices across markets instantly.' },
              { icon: '💬', title: 'Direct Chat', desc: 'Chat directly with buyers or farmers. Share photos, negotiate prices, and finalize deals — all in one place.' },
              { icon: '🗺️', title: 'Map Navigation', desc: 'Find nearby crops on the map. Get route directions to the farm for easy pickup.' },
              { icon: '💡', title: 'Smart Price Advisory', desc: 'Get smart price recommendations based on current market rates, quality grade, and MSP benchmarks.' },
              { icon: '💳', title: 'Secure Payments', desc: 'Pay token advance via UPI, PhonePe, or card. Secure transactions with Razorpay.' },
              { icon: '⭐', title: 'Trusted Ratings', desc: 'Build trust with verified reviews. See farmer ratings before making deals.' },
              { icon: '🌤️', title: 'Weather Updates', desc: 'Get location-based weather alerts. Plan your harvest and selling timeline better.' },
              { icon: '🏛️', title: 'Government Schemes', desc: 'Discover PM-Kisan, crop insurance, subsidies, and more schemes you may be eligible for.' },
            ].map((feat, i) => (
              <div key={i} className="feature-card card animate-fade-in-up" style={{ animationDelay: `${i * 0.08}s` }}>
                <div className="feature-icon">{feat.icon}</div>
                <h3 className="feature-title">{feat.title}</h3>
                <p className="feature-desc">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="section stats-section">
        <div className="container">
          <div className="stats-grid">
            <div className="stat-card">
              <AnimatedCounter end={platformStats.totalFarmers} />
              <span className="stat-label">Farmers Registered</span>
            </div>
            <div className="stat-card">
              <AnimatedCounter end={platformStats.totalBuyers} />
              <span className="stat-label">Active Buyers</span>
            </div>
            <div className="stat-card">
              <AnimatedCounter end={platformStats.activeListings} />
              <span className="stat-label">Crop Listings</span>
            </div>
            <div className="stat-card">
              <AnimatedCounter end={platformStats.successfulDeals} />
              <span className="stat-label">Successful Deals</span>
            </div>
            <div className="stat-card stat-highlight">
              <AnimatedCounter end={platformStats.avgPriceIncrease} suffix="%" />
              <span className="stat-label">Avg. Price Increase</span>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section cta-section">
        <div className="container">
          <div className="cta-card">
            <h2 className="cta-title">Ready to Join India's Smartest Agri Network?</h2>
            <p className="cta-subtitle">
              Join thousands of farmers, societies, industries, and buyers already transforming agriculture through KrushiBazaar.
            </p>
            <div className="cta-buttons" style={{ display: 'flex', justifyContent: 'center' }}>
              <Link to="/register" className="btn btn-accent btn-lg">
                🚀 Create Your Free Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <div className="navbar-brand" style={{ marginBottom: 'var(--space-3)' }}>
                <span className="brand-icon">🌾</span>
                <span className="brand-text">Krushi<span className="brand-highlight">Bazaar</span></span>
              </div>
              <p className="footer-desc">
                India's smart agricultural ecosystem connecting farmers, societies, industries, and buyers for better prices and transparent trading.
              </p>
            </div>
            <div className="footer-links-group">
              <h4>Platform</h4>
              <Link to="/register">Register</Link>
              <Link to="/login">Login</Link>
              <a href="/#features">Features</a>
              <a href="/#how-it-works">How It Works</a>
            </div>
            <div className="footer-links-group">
              <h4>For Farmers</h4>
              <Link to="/register?role=farmer">Sell Crops</Link>
              <Link to="/market-prices">Market Prices</Link>
              <Link to="/register?role=farmer">Government Schemes</Link>
              <Link to="/register?role=farmer">Weather Updates</Link>
            </div>
            <div className="footer-links-group">
              <h4>Contact</h4>
              <a href="mailto:krushibazzar01@gmail.com">krushibazzar01@gmail.com</a>
              <a href="tel:+918788880380">+91 878888XXXX</a>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Amravati, Maharashtra, India</p>
            </div>
          </div>
          <div className="footer-bottom">
            <p>© 2026 KrushiBazaar. Made with ❤️ for Indian Farmers.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
