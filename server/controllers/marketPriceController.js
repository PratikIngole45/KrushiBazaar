import asyncHandler from 'express-async-handler';
import MarketPrice from '../models/MarketPrice.js';
import { escapeRegex } from '../middleware/validators.js';

// @desc    Get all market prices (with filters)
// @route   GET /api/market-prices
// @access  Public
const getMarketPrices = asyncHandler(async (req, res) => {
  const { state, district, crop, search } = req.query;

  const query = {};

  if (state) query.state = state;
  if (district) query.district = district;
  if (crop) query.cropName = { $regex: escapeRegex(crop), $options: 'i' };
  
  if (search) {
    const safeSearch = escapeRegex(search);
    query.$or = [
      { cropName: { $regex: safeSearch, $options: 'i' } },
      { marketName: { $regex: safeSearch, $options: 'i' } }
    ];
  }

  // Sort by latest price date
  const prices = await MarketPrice.find(query)
    .sort({ priceDate: -1 })
    .limit(50); // limit to recent 50 for performance

  res.json(prices);
});

export { getMarketPrices };
