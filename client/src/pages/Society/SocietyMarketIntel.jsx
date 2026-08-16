import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './SocietyMarketIntel.css';

export default function SocietyMarketIntel() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [intelData, setIntelData] = useState([]);
  const [loading, setLoading] = useState(true);

  const categories = ['All', 'Grains', 'Pulses', 'Oilseeds', 'Spices'];

  useEffect(() => {
    const fetchMarketData = async () => {
      try {
        const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/market-prices?state=Maharashtra`);
        
        // Transform government APMC data into Society Market Intel
        const transformedData = data.slice(0, 12).map(item => {
          // Determine generic category based on crop name
          let category = 'Grains';
          const nameLower = item.cropName?.toLowerCase() || '';
          if (nameLower.includes('soybean') || nameLower.includes('groundnut')) category = 'Oilseeds';
          else if (nameLower.includes('gram') || nameLower.includes('tur') || nameLower.includes('moong')) category = 'Pulses';
          else if (nameLower.includes('turmeric') || nameLower.includes('chilli')) category = 'Spices';

          // Simulate processing margin (e.g. 20-35% markup after processing/packaging)
          const marginMultiplier = 1 + (Math.floor(Math.random() * 15) + 20) / 100;
          const processedPrice = Math.round(item.avgPrice * marginMultiplier);

          // Demand simulation
          const demandOptions = ['Low', 'Medium', 'High', 'Very High'];
          const demand = demandOptions[Math.floor(Math.random() * demandOptions.length)];

          return {
            crop: item.cropName,
            category,
            rawPrice: Math.round(item.avgPrice),
            processedPrice,
            demand,
            trend: item.trend || 'stable'
          };
        });

        setIntelData(transformedData);
      } catch (err) {
        console.error('Failed to fetch market data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchMarketData();
  }, []);

  const filteredData = activeCategory === 'All' 
    ? intelData 
    : intelData.filter(item => item.category === activeCategory);

  return (
    <div className="market-prices-container animate-fade-in-up">
      <div className="market-header">
        <h2>Market Intelligence & Pricing</h2>
        <p>Monitor raw vs processed price spreads and industry demand to maximize margins.</p>
        
        <div className="market-filters">
          {categories.map(cat => (
            <button 
              key={cat} 
              className={`filter-btn ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="prices-grid">
        {loading ? (
          <div className="spinner" style={{ margin: '2rem auto' }}></div>
        ) : filteredData.length === 0 ? (
          <p style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem', color: '#666' }}>No market data available for this category right now.</p>
        ) : filteredData.map((item, index) => {
          const margin = item.processedPrice - item.rawPrice;
          const marginPercentage = ((margin / item.rawPrice) * 100).toFixed(1);
          
          return (
            <div key={index} className="price-card">
              <div className="price-card-header">
                <h3>{item.crop}</h3>
                <span className={`trend-badge ${item.trend}`}>
                  {item.trend === 'up' ? '↗ Rising' : item.trend === 'down' ? '↘ Falling' : '→ Stable'}
                </span>
              </div>
              
              <div className="price-details">
                <div className="price-box raw">
                  <span className="price-label">Raw Price (Buy)</span>
                  <div className="price-value">₹{item.rawPrice} <span className="price-unit">/ quintal</span></div>
                </div>
                
                <div className="price-box processed">
                  <span className="price-label">Processed (Sell)</span>
                  <div className="price-value">₹{item.processedPrice} <span className="price-unit">/ quintal</span></div>
                </div>
              </div>
              
              <div className="margin-details">
                <div className="margin-stat">
                  <span className="margin-label">Gross Margin</span>
                  <div className={`margin-value ${margin > 0 ? 'positive' : ''}`}>
                    ₹{margin} (+{marginPercentage}%)
                  </div>
                </div>
                <div className="margin-stat">
                  <span className="margin-label">Industry Demand</span>
                  <div className="demand-value">{item.demand}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="market-insights card-glass" style={{ marginTop: '2rem', padding: '1.5rem' }}>
        <h3>💡 Pro-Tip</h3>
        <p style={{ marginTop: '0.5rem', color: 'var(--text-secondary)' }}>
          <strong>Turmeric</strong> and <strong>Rice (Basmati)</strong> are showing incredibly strong demand from urban industries. Consider raising your procurement volume for these crops this week to lock in high margins.
        </p>
      </div>
    </div>
  );
}
