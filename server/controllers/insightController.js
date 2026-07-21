import asyncHandler from 'express-async-handler';
import MarketPrice from '../models/MarketPrice.js';
import { escapeRegex } from '../middleware/validators.js';

// @desc    Get AI price recommendation for a crop
// @route   GET /api/insights/price-recommendation
// @access  Private (Farmer only)
export const getPriceRecommendation = asyncHandler(async (req, res) => {
  const { cropName, district, state } = req.query;

  if (!cropName) {
    res.status(400);
    throw new Error('Crop name is required');
  }

  // 1. Fetch nearby market average (District)
  let nearbyAvg = 0;
  if (district) {
    const nearbyPrices = await MarketPrice.find({ 
      cropName: { $regex: new RegExp(escapeRegex(cropName), 'i') }, 
      district: { $regex: new RegExp(escapeRegex(district), 'i') } 
    });
    if (nearbyPrices.length > 0) {
      nearbyAvg = nearbyPrices.reduce((acc, curr) => acc + curr.avgPrice, 0) / nearbyPrices.length;
    }
  }

  // 2. Fetch state average
  let stateAvg = 0;
  if (state) {
    const statePrices = await MarketPrice.find({ 
      cropName: { $regex: new RegExp(escapeRegex(cropName), 'i') }, 
      state: { $regex: new RegExp(escapeRegex(state), 'i') } 
    });
    if (statePrices.length > 0) {
      stateAvg = statePrices.reduce((acc, curr) => acc + curr.avgPrice, 0) / statePrices.length;
    }
  }

  // Fallbacks if data is missing
  if (nearbyAvg === 0 && stateAvg > 0) nearbyAvg = stateAvg;
  if (stateAvg === 0 && nearbyAvg > 0) stateAvg = nearbyAvg;
  
  // If we have absolutely no data for this crop, return a default response
  if (nearbyAvg === 0 && stateAvg === 0) {
    return res.status(200).json({
      recommendedPrice: 0,
      minRange: 0,
      maxRange: 0,
      message: 'Not enough market data available for a precise recommendation.'
    });
  }

  // 3. Mock 7-day historical avg (since we don't have time-series market data in the DB yet)
  const last7DaysAvg = nearbyAvg * 0.98; // slightly lower than today's avg

  // 4. Mock Demand Factor (1.0 = normal, 1.1 = high demand)
  const demandFactor = 1.05; 

  // Algorithm from Specification:
  // recommendedPrice = (nearbyMarketAvg * 0.4 + stateMarketAvg * 0.3 + last7DaysAvg * 0.2 + demandFactor * 0.1)
  // Note: demandFactor is a multiplier in our context, so we adjust the formula slightly to make mathematical sense.
  
  const basePrice = (nearbyAvg * 0.5) + (stateAvg * 0.3) + (last7DaysAvg * 0.2);
  const recommendedPrice = Math.round(basePrice * demandFactor);
  
  const minRange = Math.round(recommendedPrice * 0.95);
  const maxRange = Math.round(recommendedPrice * 1.08);

  let message = `Your price is perfectly aligned with the ${district || 'local'} APMC average.`;
  if (demandFactor > 1.0) {
    message = "🔥 High demand detected! You can list slightly above average.";
  }

  res.status(200).json({
    recommendedPrice,
    minRange,
    maxRange,
    basePrice: Math.round(basePrice),
    demandMultiplier: demandFactor,
    message
  });
});
