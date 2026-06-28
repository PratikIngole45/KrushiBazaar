import asyncHandler from 'express-async-handler';
import MarketPrice from '../models/MarketPrice.js';

// @desc    Get all market prices (with filters)
// @route   GET /api/market-prices
// @access  Public
const getMarketPrices = asyncHandler(async (req, res) => {
  const { state, district, crop, search } = req.query;

  const query = {};

  if (state) query.state = state;
  if (district) query.district = district;
  if (crop) query.cropName = { $regex: crop, $options: 'i' };
  
  if (search) {
    query.$or = [
      { cropName: { $regex: search, $options: 'i' } },
      { marketName: { $regex: search, $options: 'i' } }
    ];
  }

  // Sort by latest price date
  const prices = await MarketPrice.find(query)
    .sort({ priceDate: -1 })
    .limit(50); // limit to recent 50 for performance

  res.json(prices);
});

export { getMarketPrices };
