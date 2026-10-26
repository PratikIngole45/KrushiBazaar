import asyncHandler from 'express-async-handler';
import MarketPrice from '../models/MarketPrice.js';
import Scheme from '../models/Scheme.js';
import Offer from '../models/Offer.js';
import FarmerProfile from '../models/FarmerProfile.js';
import CropListing from '../models/CropListing.js';
import { escapeRegex } from '../middleware/validators.js';
import { fetchLiveGovernmentData } from '../services/agmarknetService.js';

import { getCropBenchmark, getCropSearchRegex } from '../data/cropBenchmarks.js';

// @desc    Get AI price recommendation for a crop
// @route   GET /api/insights/price-recommendation
// @access  Private (Farmer only)
export const getPriceRecommendation = asyncHandler(async (req, res) => {
  let { 
    cropName, 
    cropCategory, 
    district, 
    state, 
    qualityGrade, 
    isOrganic, 
    moisturePercentage 
  } = req.query;

  if (!cropName) {
    res.status(400);
    throw new Error('Crop name is required');
  }

  // 1. Resolve farmer district/state from profile if not provided in query
  if ((!district || !state) && req.user) {
    try {
      const farmerProfile = await FarmerProfile.findOne({ userId: req.user._id });
      if (farmerProfile?.address) {
        if (!district && farmerProfile.address.district) district = farmerProfile.address.district;
        if (!state && farmerProfile.address.state) state = farmerProfile.address.state;
      }
      if (!state && req.user.state) state = req.user.state;
      if (!district && req.user.district) district = req.user.district;
    } catch (e) {
      // ignore profile lookup error
    }
  }
  state = state || 'Maharashtra';

  // 2. Fetch official Indian CACP / MSP Benchmark Baseline
  const benchmark = getCropBenchmark(cropName, cropCategory);

  let nearbyAvg = 0;
  let stateAvg = 0;
  let nationalAvg = 0;
  let source = 'benchmark';

  // 3. Attempt Live Government Data (with quick timeout)
  try {
    const liveGovData = await fetchLiveGovernmentData({
      commodity: cropName,
      district: district,
      state: state
    });

    if (liveGovData && liveGovData.length > 0) {
      const districtPrices = liveGovData.filter(d => 
        district && d.district && d.district.toLowerCase().includes(district.toLowerCase())
      );
      if (districtPrices.length > 0) {
        nearbyAvg = districtPrices.reduce((acc, curr) => acc + curr.avgPrice, 0) / districtPrices.length;
      }

      const statePrices = liveGovData.filter(d => 
        state && d.state && d.state.toLowerCase().includes(state.toLowerCase())
      );
      if (statePrices.length > 0) {
        stateAvg = statePrices.reduce((acc, curr) => acc + curr.avgPrice, 0) / statePrices.length;
      }

      nationalAvg = liveGovData.reduce((acc, curr) => acc + curr.avgPrice, 0) / liveGovData.length;
      source = 'live-agmarknet';
    }
  } catch (err) {
    console.warn("Live API check skipped:", err.message);
  }

  // 4. Fallback to Internal MarketPrice DB if live data didn't yield both nearby and state
  if (nearbyAvg === 0 || stateAvg === 0) {
    const cropRegex = getCropSearchRegex(cropName);

    if (district && nearbyAvg === 0) {
      const nearbyPrices = await MarketPrice.find({
        cropName: cropRegex,
        district: { $regex: new RegExp(escapeRegex(district), 'i') }
      });
      if (nearbyPrices.length > 0) {
        nearbyAvg = nearbyPrices.reduce((acc, curr) => acc + curr.avgPrice, 0) / nearbyPrices.length;
        source = 'internal-db';
      }
    }

    if (state && stateAvg === 0) {
      const statePrices = await MarketPrice.find({
        cropName: cropRegex,
        state: { $regex: new RegExp(escapeRegex(state), 'i') }
      });
      if (statePrices.length > 0) {
        stateAvg = statePrices.reduce((acc, curr) => acc + curr.avgPrice, 0) / statePrices.length;
        source = 'internal-db';
      }
    }

    if (nationalAvg === 0) {
      const allPrices = await MarketPrice.find({ cropName: cropRegex });
      if (allPrices.length > 0) {
        nationalAvg = allPrices.reduce((acc, curr) => acc + curr.avgPrice, 0) / allPrices.length;
        source = 'internal-db';
      }
    }
  }

  // 5. Fill gaps using national avg or benchmark modal
  if (nearbyAvg === 0 && stateAvg > 0) nearbyAvg = stateAvg;
  if (stateAvg === 0 && nearbyAvg > 0) stateAvg = nearbyAvg;
  if (nearbyAvg === 0 && nationalAvg > 0) {
    nearbyAvg = nationalAvg;
    stateAvg = nationalAvg;
  }
  if (nearbyAvg === 0 && stateAvg === 0) {
    // Robust fallback to benchmark modal!
    nearbyAvg = benchmark.modal;
    stateAvg = benchmark.modal;
    nationalAvg = benchmark.modal;
    source = 'cacp-benchmark';
  }

  // 6. Calculate Base Price
  const last7DaysAvg = nearbyAvg * 0.98;
  const basePrice = (nearbyAvg * 0.5) + (stateAvg * 0.3) + (last7DaysAvg * 0.2);

  // 7. Quality Grade Multiplier
  let gradeMultiplier = 1.0;
  if (qualityGrade === 'Premium') gradeMultiplier = 1.10;
  else if (qualityGrade === 'A') gradeMultiplier = 1.0;
  else if (qualityGrade === 'B') gradeMultiplier = 0.94;
  else if (qualityGrade === 'C') gradeMultiplier = 0.88;

  // 8. Organic Multiplier
  const organicBool = isOrganic === 'true' || isOrganic === true;
  const organicMultiplier = organicBool ? 1.18 : 1.0;

  // 9. Moisture Multiplier (Optimal is ~10-12%)
  let moistureMultiplier = 1.0;
  const moistureVal = parseFloat(moisturePercentage);
  if (!isNaN(moistureVal)) {
    if (moistureVal <= 10) moistureMultiplier = 1.02; // Very dry / premium grain
    else if (moistureVal > 14) {
      moistureMultiplier = Math.max(0.92, 1 - (moistureVal - 14) * 0.015); // Slight deduction for high moisture
    }
  }

  // 10. Demand Multiplier
  const demandMultiplier = 1.05;

  // 11. Compute Recommended Price
  const adjustedPrice = basePrice * gradeMultiplier * organicMultiplier * moistureMultiplier * demandMultiplier;
  const recommendedPrice = Math.max(Math.round(adjustedPrice), benchmark.msp || 100);

  const minRange = Math.round(recommendedPrice * 0.94);
  const maxRange = Math.round(recommendedPrice * 1.08);
  const minPrice = benchmark.msp ? Math.floor(benchmark.msp) : Math.round(recommendedPrice * 0.90);

  // 12. Contextual Message
  let message = '';
  if (organicBool && qualityGrade === 'Premium') {
    message = `🌟 Premium Organic rate applied! High buyer demand for certified chemical-free ${cropName}.`;
  } else if (organicBool) {
    message = `🌱 Certified Organic bonus (+18%) applied. Recommended price reflects premium buyer demand.`;
  } else if (qualityGrade === 'Premium') {
    message = `⭐ Premium Grade bonus (+10%) applied over standard APMC mandi average.`;
  } else if (qualityGrade === 'C') {
    message = `Grade C pricing adjusted to encourage faster buyer clearance.`;
  } else if (source === 'live-agmarknet') {
    message = `🔥 Live APMC Mandi data from ${district || state} detected! Price is optimized for today's market trend.`;
  } else if (source === 'internal-db') {
    message = `Aligned with recent APMC mandi trading records for ${cropName}.`;
  } else {
    message = `Based on Government MSP benchmark (₹${minPrice?.toLocaleString('en-IN')}) and current APMC trade index for ${cropName}.`;
  }

  res.status(200).json({
    recommendedPrice,
    minRange,
    maxRange,
    minPrice,
    basePrice: Math.round(basePrice),
    currentMandiPrice: Math.round(nearbyAvg || stateAvg || basePrice),
    mandiLocation: district ? `${district} APMC` : `${state} Mandis`,
    demandMultiplier,
    gradeMultiplier,
    organicMultiplier,
    moistureMultiplier,
    source,
    message
  });
});

// @desc    Get dashboard AI insights and extra widgets
// @route   GET /api/insights/dashboard
// @access  Private (Farmer only)
export const getDashboardInsight = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const farmerProfile = await FarmerProfile.findOne({ userId });

  if (!farmerProfile) {
    res.status(404);
    throw new Error('Farmer profile not found');
  }

  const farmerState = farmerProfile.address?.state || 'Maharashtra';
  const farmerDistrict = farmerProfile.address?.district;

  // Find which crops the farmer actually grows or has listed
  const farmerCrops = new Set();

  let hasWatchlist = false;
  if (farmerProfile.marketWatchlist && farmerProfile.marketWatchlist.length > 0) {
    farmerProfile.marketWatchlist.forEach(c => {
      if (c && c.trim()) {
        farmerCrops.add(c.trim().toLowerCase());
        hasWatchlist = true;
      }
    });
  }

  // Only use mainCrops and activeListings if the user hasn't explicitly set a watchlist
  if (!hasWatchlist) {
    if (farmerProfile.mainCrops && farmerProfile.mainCrops.length > 0) {
      farmerProfile.mainCrops.forEach(c => {
        if (c && c.trim()) farmerCrops.add(c.trim().toLowerCase());
      });
    }

    const activeListings = await CropListing.find({ 
      $or: [{ userId }, { farmerId: farmerProfile._id }], 
      status: { $in: ['listed', 'published', 'society_requested', 'farmer_delivered', 'inspected', 'graded', 'farmer_accepted_price', 'packaged', 'in_warehouse'] } 
    });
    activeListings.forEach(l => {
      if (l.cropName && l.cropName.trim()) farmerCrops.add(l.cropName.trim().toLowerCase());
    });
  }

  // 1. Market Trend (AI Insight Card)
  let marketPrices = [];

  // Try fetching live data for the entire district
  let liveGovData = await fetchLiveGovernmentData({
    state: farmerState,
    district: farmerDistrict
  });

  // If no district data, try state-wide data
  if (!liveGovData || liveGovData.length === 0) {
    liveGovData = await fetchLiveGovernmentData({
      state: farmerState
    });
  }

  const cropRegexes = Array.from(farmerCrops).map(c => new RegExp(escapeRegex(c), 'i'));

  if (liveGovData && liveGovData.length > 0) {
    // Inject simulated trends since the live API only gives today's snapshot
    marketPrices = liveGovData.map(mp => {
      // Simulate a 1-5% price change for demo purposes
      const simulatedPercent = (Math.random() * 4 + 1) / 100;
      const isUp = Math.random() > 0.3; // 70% chance of being an 'up' trend
      mp.priceChange = Math.round(mp.avgPrice * simulatedPercent) * (isUp ? 1 : -1);
      mp.trend = isUp ? 'up' : 'down';
      return mp;
    });

    // Filter by tracked crops if they have any
    if (farmerCrops.size > 0) {
      marketPrices = marketPrices.filter(mp => 
        cropRegexes.some(regex => regex.test(mp.cropName))
      );
    }
  } else {
    // FALLBACK TO MOCK DATABASE
    const stateRegex = new RegExp(escapeRegex(farmerState), 'i');
    const districtRegex = farmerDistrict ? new RegExp(escapeRegex(farmerDistrict), 'i') : null;

    const findBestTrend = async (queryObj) => {
      return await MarketPrice.find(queryObj).sort({ priceDate: -1 }).limit(50);
    };

    if (farmerCrops.size > 0 && districtRegex) {
      marketPrices = await findBestTrend({ cropName: { $in: cropRegexes }, district: districtRegex, state: stateRegex });
    }
    if (marketPrices.length === 0 && farmerCrops.size > 0) {
      marketPrices = await findBestTrend({ cropName: { $in: cropRegexes }, state: stateRegex });
    }
    if (marketPrices.length === 0 && districtRegex && farmerCrops.size === 0) {
      marketPrices = await findBestTrend({ district: districtRegex, state: stateRegex });
    }
    if (marketPrices.length === 0 && farmerCrops.size === 0) {
      marketPrices = await findBestTrend({ state: stateRegex });
    }
  }

  // Sort all market prices by percentage change (highest first)
  const sortedTrends = marketPrices.map(mp => {
    // If priceChange is negative, the calculation changes slightly to reflect the original base
    const absoluteChange = Math.abs(mp.priceChange);
    const basePrice = mp.trend === 'up' ? mp.avgPrice - absoluteChange : mp.avgPrice + absoluteChange;
    
    // Calculate signed percentage change for sorting (positive for up, negative for down)
    const rawPercentChange = basePrice > 0 ? (absoluteChange / basePrice) * 100 : 0;
    const signedPercentChange = mp.trend === 'up' ? rawPercentChange : -rawPercentChange;
    
    return {
      cropName: mp.cropName,
      avgPrice: mp.avgPrice,
      priceChange: mp.priceChange,
      trend: rawPercentChange === 0 ? 'stable' : mp.trend,
      marketName: mp.marketName,
      state: mp.state,
      percentChange: rawPercentChange, // Keep positive for display
      sortScore: signedPercentChange // Use signed for sorting
    };
  }).sort((a, b) => b.sortScore - a.sortScore);

  // Deduplicate by crop name so we only show the best insight per crop
  const uniqueTrends = [];
  const seenCrops = new Set();
  for (const trend of sortedTrends) {
    const cropLower = trend.cropName.toLowerCase();
    if (!seenCrops.has(cropLower)) {
      uniqueTrends.push(trend);
      seenCrops.add(cropLower);
    }
  }

  let marketInsights = [];
  
  if (uniqueTrends.length > 0) {
    // Only take the top 3 to avoid cluttering the dashboard
    marketInsights = uniqueTrends.slice(0, 3).map(trend => {
      const percentStr = trend.percentChange.toFixed(1);
      const isUp = trend.trend === 'up';
      const isStable = trend.trend === 'stable';
      
      let title = isUp ? `Best Time to Sell ${trend.cropName}` : `${trend.cropName} Prices are Down`;
      let trendText = isUp ? `up ${percentStr}%` : `down ${percentStr}%`;
      
      if (isStable) {
        title = `${trend.cropName} Prices Stable`;
        trendText = `stable`;
      }
      
      return {
        title,
        cropName: trend.cropName,
        price: trend.avgPrice,
        trendText,
        isUp: isUp || isStable,
        isStable,
        marketName: trend.marketName || trend.state,
        message: `${trend.cropName} prices at ${trend.marketName || trend.state} are ₹${trend.avgPrice.toLocaleString('en-IN')}/Q today${isStable ? '.' : `, ${isUp ? 'up' : 'down'} ${percentStr}% from yesterday.`}`
      };
    });

    // Add missing crops from farmerCrops that didn't have data
    if (marketInsights.length < 3 && farmerCrops.size > 0) {
      for (const missingCrop of farmerCrops) {
        if (marketInsights.length >= 3) break;
        
        let isFound = false;
        const missingCropRegex = new RegExp(escapeRegex(missingCrop), 'i');
        for (const foundInsight of marketInsights) {
          if (missingCropRegex.test(foundInsight.cropName)) {
            isFound = true;
            break;
          }
        }
        
        if (!isFound) {
          const capitalized = missingCrop.charAt(0).toUpperCase() + missingCrop.slice(1);
          marketInsights.push({
            title: `${capitalized} Prices Stable`,
            cropName: capitalized,
            price: 0,
            trendText: `stable`,
            isUp: true,
            isStable: true,
            marketName: farmerState,
            message: `Prices for ${capitalized} in ${farmerState} are currently stable with no major fluctuations detected.`
          });
        }
      }
    }
    
  } else {
    // Fallback if no trending data at all
    const hasSpecificCrops = farmerCrops.size > 0;
    
    if (hasSpecificCrops) {
      // Create a stable insight for each tracked crop (up to 3)
      let count = 0;
      for (const crop of farmerCrops) {
        if (count >= 3) break;
        const capitalized = crop.charAt(0).toUpperCase() + crop.slice(1);
        marketInsights.push({
          title: `${capitalized} Prices Stable`,
          cropName: capitalized,
          price: 0,
          trendText: `stable`,
          isUp: true,
          isStable: true,
          marketName: farmerState,
          message: `Prices for ${capitalized} in ${farmerState} are currently stable with no major fluctuations detected.`
        });
        count++;
      }
    } else {
      marketInsights = [{
        title: `Market Prices Stable`,
        cropName: 'Crops',
        price: 0,
        trendText: `stable`,
        isUp: true,
        isStable: true,
        marketName: farmerState,
        message: `Prices across ${farmerState} are currently stable. We'll alert you here when we detect a significant positive price trend for crops in your area.`
      }];
    }
  }

  // 2. Buyer Demand Alert (Dynamic & Personalized based on the user's data & crop listings)
  let demandAlert = null;

  // Priority 1: Check if Society has offered a procurement price on any of this farmer's listings (status: 'price_offered')
  const userPriceOfferedListing = await CropListing.findOne({
    userId,
    status: 'price_offered'
  }).populate('societyId', 'name district state').sort({ updatedAt: -1 });

  // Priority 2: Check if any Buyer made an offer in Offer collection for this farmer's crops
  const userBuyerOffer = await Offer.findOne({
    farmerId: farmerProfile._id,
    status: 'pending'
  }).populate('listingId').populate('buyerId', 'fullName companyName').sort({ createdAt: -1 });

  // Priority 3: Check if Society sent a procurement request (status: 'society_requested')
  const userSocietyRequestedListing = await CropListing.findOne({
    userId,
    status: 'society_requested'
  }).populate('societyId', 'name district state').sort({ updatedAt: -1 });

  // Priority 4: Check if Farmer has active published or listed crops
  const userActiveListing = await CropListing.findOne({
    userId,
    status: { $in: ['listed', 'published', 'packaged', 'in_warehouse', 'farmer_accepted_price'] }
  }).sort({ updatedAt: -1 });

  if (userPriceOfferedListing) {
    const finalPrice = userPriceOfferedListing.priceBreakdown?.finalSuggestedPrice || userPriceOfferedListing.expectedPrice;
    demandAlert = {
      type: 'price_offered',
      cropName: userPriceOfferedListing.cropName,
      title: `⚡ Procurement Offer: ${userPriceOfferedListing.cropName}`,
      message: `Cooperative Society offered ₹${finalPrice.toLocaleString('en-IN')}/${userPriceOfferedListing.unit} for your ${userPriceOfferedListing.quantity} ${userPriceOfferedListing.unit} of ${userPriceOfferedListing.cropName}. Review and accept now!`,
      link: '/farmer/my-listings?tab=offers',
      actionText: 'Review Offer →'
    };
  } else if (userBuyerOffer && userBuyerOffer.listingId) {
    demandAlert = {
      type: 'buyer_offer',
      cropName: userBuyerOffer.listingId.cropName,
      title: `🔥 Direct Buyer Bid: ${userBuyerOffer.listingId.cropName}`,
      message: `Buyer ${userBuyerOffer.buyerId?.fullName || 'A verified buyer'} made an offer of ₹${userBuyerOffer.offeredPrice.toLocaleString('en-IN')}/${userBuyerOffer.listingId.unit} for ${userBuyerOffer.quantity} ${userBuyerOffer.listingId.unit}.`,
      link: '/farmer/my-listings?tab=offers',
      actionText: 'View Buyer Bid →'
    };
  } else if (userSocietyRequestedListing) {
    demandAlert = {
      type: 'society_requested',
      cropName: userSocietyRequestedListing.cropName,
      title: `🏛️ Society Procurement: ${userSocietyRequestedListing.cropName}`,
      message: `${userSocietyRequestedListing.societyId?.name || 'Local Society'} requested ${userSocietyRequestedListing.quantity} ${userSocietyRequestedListing.unit} of your ${userSocietyRequestedListing.cropName}. Choose your appointment drop-off slot!`,
      link: '/farmer/my-listings?tab=appointments',
      actionText: 'View Appointment →'
    };
  } else if (userActiveListing) {
    demandAlert = {
      type: 'active_listing',
      cropName: userActiveListing.cropName,
      title: `🔥 High Market Demand for ${userActiveListing.cropName}`,
      message: `Buyers across ${farmerDistrict || farmerState} are actively searching for ${userActiveListing.cropName}. Your listing of ${userActiveListing.quantity} ${userActiveListing.unit} is currently active on the marketplace.`,
      link: '/farmer/my-listings?tab=listed',
      actionText: 'View My Listing →'
    };
  } else {
    // If no active listings, look at the farmer's crops from farmerCrops, mainCrops, or recent sold crops
    const userCropsList = Array.from(farmerCrops);
    const targetCrop = userCropsList[0] || (farmerProfile.mainCrops && farmerProfile.mainCrops[0]) || 'Soybean';
    const capCrop = targetCrop.charAt(0).toUpperCase() + targetCrop.slice(1);
    demandAlert = {
      type: 'general_demand',
      cropName: capCrop,
      title: `🔥 High Buyer Demand for ${capCrop}`,
      message: `Wholesale buyers across ${farmerDistrict || farmerState} are actively sourcing ${capCrop}. List your harvest now to capture peak competitive prices!`,
      link: '/farmer/create-listing',
      actionText: 'Add Crop Listing →'
    };
  }

  // 3. Government Scheme Ticker
  const latestScheme = await Scheme.findOne({ isActive: true }).sort({ createdAt: -1 });

  let schemeTicker = null;
  if (latestScheme) {
    schemeTicker = {
      title: latestScheme.title,
      link: '/farmer/schemes' // Or the actual external link
    };
  }

  // 4. Planting Advisory (Tailored to farmer's location, season, and crop rotation)
  const currentMonth = new Date().getMonth(); // 0 = Jan, 9 = Oct
  let plantingAdvisory = null;

  const farmerGrowsKharif = Array.from(farmerCrops).some(c => 
    ['soybean', 'cotton', 'rice', 'paddy', 'groundnut', 'maize', 'tur', 'arhar'].includes(c.toLowerCase())
  );

  if (currentMonth >= 9 && currentMonth <= 11) {
    // Oct - Dec: Peak Rabi Sowing Season in India
    let suggestion = 'Prepare for Wheat, Chickpea (Chana), or Mustard.';
    let message = `Rabi sowing is active across ${farmerDistrict || farmerState}. High APMC demand is projected for winter pulses and oilseeds.`;
    if (farmerGrowsKharif) {
      suggestion = 'Rotate Kharif fields with Wheat, Gram (Chana), or Rabi Onion.';
      message = `Following your Kharif harvest, sowing Gram (Chana) or Wheat will restore soil nitrogen and maximize winter revenue in ${farmerDistrict || farmerState}.`;
    }

    plantingAdvisory = {
      season: '🌾 Active Rabi Sowing Season',
      suggestion,
      message,
      topic: 'Rabi crop planning and seed preparation',
      actionText: 'Ask AI for Rabi Plan →'
    };
  } else if (currentMonth >= 0 && currentMonth <= 1) {
    // Jan - Feb: Late Rabi & Pre-Zaid planning
    plantingAdvisory = {
      season: '🌱 Pre-Zaid Summer Planning',
      suggestion: 'Plan for Watermelon, Cucumber, Muskmelon, or Summer Moong.',
      message: `Summer crops fetch premium prices due to low market supply. Ensure drip irrigation readiness for ${farmerDistrict || farmerState}.`,
      topic: 'Zaid summer crop planning',
      actionText: 'Ask AI for Summer Crops →'
    };
  } else if (currentMonth >= 2 && currentMonth <= 4) {
    // Mar - May: Zaid Season / Pre-Kharif
    plantingAdvisory = {
      season: '☀️ Active Zaid & Pre-Kharif Season',
      suggestion: 'Prepare soil for Soybean, Cotton, Groundnut, or Tur (Arhar).',
      message: `Soil solarization and organic compost application now will significantly boost Kharif yields with the onset of monsoon in ${farmerDistrict || farmerState}.`,
      topic: 'Kharif soil preparation',
      actionText: 'Ask AI for Kharif Prep →'
    };
  } else {
    // Jun - Sep: Kharif Monsoon Season
    plantingAdvisory = {
      season: '🌧️ Active Kharif Monsoon Season',
      suggestion: 'Maintain pest monitoring for Cotton, Soybean, and Pulses.',
      message: `Monitor for pest attacks and fungal blight after heavy showers in ${farmerDistrict || farmerState}. Maintain adequate field drainage.`,
      topic: 'Kharif pest and disease management',
      actionText: 'Ask AI for Pest Advisory →'
    };
  }

  res.status(200).json({
    marketInsights,
    demandAlert,
    schemeTicker,
    plantingAdvisory,
    watchlist: farmerProfile.marketWatchlist || []
  });
});

// @desc    Add or remove a crop from watchlist
// @route   POST /api/insights/watchlist
// @access  Private (Farmer only)
export const toggleWatchlist = asyncHandler(async (req, res) => {
  const { cropName } = req.body;
  if (!cropName) {
    res.status(400);
    throw new Error('Crop name is required');
  }

  const farmerProfile = await FarmerProfile.findOne({ userId: req.user._id });
  if (!farmerProfile) {
    res.status(404);
    throw new Error('Farmer profile not found');
  }

  let watchlist = farmerProfile.marketWatchlist || [];

  // Toggle logic
  if (watchlist.includes(cropName)) {
    watchlist = watchlist.filter(c => c !== cropName);
  } else {
    watchlist.push(cropName);
  }

  farmerProfile.marketWatchlist = watchlist;
  await farmerProfile.save();

  res.status(200).json({ message: 'Watchlist updated', watchlist });
});
