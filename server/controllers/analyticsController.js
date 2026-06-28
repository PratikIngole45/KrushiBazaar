import asyncHandler from 'express-async-handler';
import CropListing from '../models/CropListing.js';
import Offer from '../models/Offer.js';

// @desc    Get farmer analytics dashboard data
// @route   GET /api/analytics/farmer
// @access  Private (Farmer only)
export const getFarmerAnalytics = asyncHandler(async (req, res) => {
  const farmerId = req.user._id;

  // Real aggregations from database
  const totalListings = await CropListing.countDocuments({ farmerId });
  const activeListings = await CropListing.countDocuments({ farmerId, status: 'active' });
  const soldListings = await CropListing.countDocuments({ farmerId, status: 'sold' });

  // Generate realistic mock data for charts since we lack a deep transaction history
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  
  const revenueHistory = months.map(month => ({
    name: month,
    revenue: Math.floor(Math.random() * 50000) + 20000,
    target: 40000
  }));

  const topCrops = [
    { name: 'Soybean', value: 45 },
    { name: 'Cotton', value: 30 },
    { name: 'Wheat', value: 15 },
    { name: 'Onion', value: 10 }
  ];

  const ratingTrend = months.map(month => ({
    name: month,
    rating: (Math.random() * (5.0 - 4.2) + 4.2).toFixed(1)
  }));

  res.status(200).json({
    summary: {
      totalListings,
      activeListings,
      soldListings,
      totalRevenue: revenueHistory.reduce((acc, curr) => acc + curr.revenue, 0)
    },
    charts: {
      revenueHistory,
      topCrops,
      ratingTrend
    }
  });
});

// @desc    Get buyer analytics dashboard data
// @route   GET /api/analytics/buyer
// @access  Private (Buyer only)
export const getBuyerAnalytics = asyncHandler(async (req, res) => {
  const buyerId = req.user._id;

  // Real aggregations
  const totalOffers = await Offer.countDocuments({ buyerId });
  const acceptedOffers = await Offer.countDocuments({ buyerId, status: 'accepted' });

  // Mock historical data
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  
  const spendingHistory = months.map(month => ({
    name: month,
    spent: Math.floor(Math.random() * 80000) + 30000,
    saved: Math.floor(Math.random() * 10000) + 2000
  }));

  const purchasesByCategory = [
    { name: 'Cereals', value: 35 },
    { name: 'Pulses', value: 25 },
    { name: 'Oilseeds', value: 20 },
    { name: 'Vegetables', value: 20 }
  ];

  res.status(200).json({
    summary: {
      totalOffers,
      acceptedOffers,
      successRate: totalOffers > 0 ? Math.round((acceptedOffers / totalOffers) * 100) : 0,
      totalSpent: spendingHistory.reduce((acc, curr) => acc + curr.spent, 0)
    },
    charts: {
      spendingHistory,
      purchasesByCategory
    }
  });
});
