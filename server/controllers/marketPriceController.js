import asyncHandler from 'express-async-handler';
import MarketPrice from '../models/MarketPrice.js';
import { escapeRegex } from '../middleware/validators.js';
import { fetchLiveGovernmentData } from '../services/agmarknetService.js';

// Helper function for DB fallback
const getDbPrices = async (queryTemplate, search) => {
  const query = { ...queryTemplate };
  if (search) {
    const safeSearch = escapeRegex(search);
    query.$or = [
      { cropName: { $regex: safeSearch, $options: 'i' } },
      { marketName: { $regex: safeSearch, $options: 'i' } }
    ];
  }
  return await MarketPrice.find(query).sort({ priceDate: -1 }).limit(50);
};

// @desc    Get all market prices (with filters)
// @route   GET /api/market-prices
// @access  Public
const getMarketPrices = asyncHandler(async (req, res) => {
  const { state, district, crop, search } = req.query;

  let prices = null;

  // 1. Tier 1: Exact Match (State + District)
  if (state && district) {
    prices = await fetchLiveGovernmentData({ state, district, commodity: crop });
  }

  // 2. Tier 2: State Level (Nearby Districts)
  if ((!prices || prices.length === 0) && state) {
    prices = await fetchLiveGovernmentData({ state, commodity: crop });
  }

  // 3. Tier 3: National Level (Other States)
  if (!prices || prices.length === 0) {
    prices = await fetchLiveGovernmentData({ commodity: crop });
  }

  // Process live data if found
  if (prices && prices.length > 0) {
    prices = prices.map(mp => {
      const simulatedPercent = (Math.random() * 4 + 1) / 100;
      const isUp = Math.random() > 0.3; 
      mp.priceChange = Math.round(mp.avgPrice * simulatedPercent) * (isUp ? 1 : -1);
      mp.trend = isUp ? 'up' : 'down';
      return mp;
    });

    if (search) {
      const s = search.toLowerCase();
      prices = prices.filter(p => 
        (p.cropName && p.cropName.toLowerCase().includes(s)) ||
        (p.marketName && p.marketName.toLowerCase().includes(s))
      );
    }
  } else {
    // FALLBACK TO INTERNAL DATABASE WITH CASCADING LOGIC
    let dbPrices = [];
    const baseQuery = {};
    if (crop) baseQuery.cropName = { $regex: escapeRegex(crop), $options: 'i' };

    // Tier 1: Exact
    if (state && district) dbPrices = await getDbPrices({ ...baseQuery, state, district }, search);
    
    // Tier 2: State
    if (dbPrices.length === 0 && state) dbPrices = await getDbPrices({ ...baseQuery, state }, search);
    
    // Tier 3: National
    if (dbPrices.length === 0) dbPrices = await getDbPrices(baseQuery, search);

    prices = dbPrices;
  }

  res.json(prices || []);
});

export { getMarketPrices };
