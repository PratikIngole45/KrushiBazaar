import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import CropListing from '../models/CropListing.js';
import Transaction from '../models/Transaction.js';
import FarmerProfile from '../models/FarmerProfile.js';
import BuyerProfile from '../models/BuyerProfile.js';

// @desc    Get overall system statistics
// @route   GET /api/admin/stats
// @access  Private/Admin
export const getSystemStats = asyncHandler(async (req, res) => {
  const totalFarmers = await User.countDocuments({ role: 'farmer' });
  const totalBuyers = await User.countDocuments({ role: 'buyer' });
  const activeListings = await CropListing.countDocuments({ status: 'active' });
  
  // Aggregate total transaction volume
  const volumeResult = await Transaction.aggregate([
    { $match: { status: 'completed' } },
    { $group: { _id: null, totalVolume: { $sum: '$amount' } } }
  ]);
  
  const totalVolume = volumeResult.length > 0 ? volumeResult[0].totalVolume : 0;

  res.json({
    totalUsers: totalFarmers + totalBuyers,
    totalFarmers,
    totalBuyers,
    activeListings,
    totalVolume
  });
});

// @desc    Get all users with basic filtering
// @route   GET /api/admin/users
// @access  Private/Admin
export const getUsers = asyncHandler(async (req, res) => {
  const { role } = req.query;
  const query = role ? { role } : { role: { $in: ['farmer', 'buyer'] } };
  
  const users = await User.find(query).select('-password').sort('-createdAt').lean();
  
  const farmerIds = users.filter(u => u.role === 'farmer').map(u => u._id);
  const buyerIds = users.filter(u => u.role === 'buyer').map(u => u._id);

  const farmers = await FarmerProfile.find({ userId: { $in: farmerIds } }).select('userId fullName');
  const buyers = await BuyerProfile.find({ userId: { $in: buyerIds } }).select('userId fullName companyName');

  const farmerMap = {};
  farmers.forEach(f => { farmerMap[f.userId.toString()] = f.fullName; });

  const buyerMap = {};
  buyers.forEach(b => { buyerMap[b.userId.toString()] = b.fullName || b.companyName; });

  const enhancedUsers = users.map(u => {
    let name = 'Unnamed User';
    if (u.role === 'farmer') name = farmerMap[u._id.toString()] || name;
    if (u.role === 'buyer') name = buyerMap[u._id.toString()] || name;
    return { ...u, name };
  });

  res.json(enhancedUsers);
});

// @desc    Toggle user active status (suspend/unban)
// @route   PUT /api/admin/users/:id/status
// @access  Private/Admin
export const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Prevent admin from suspending themselves
  if (user._id.toString() === req.user._id.toString()) {
    res.status(400);
    throw new Error('Cannot suspend yourself');
  }

  const newStatus = !user.isActive;
  await User.findByIdAndUpdate(user._id, { isActive: newStatus });

  res.json({ 
    message: `User ${newStatus ? 'activated' : 'suspended'} successfully`,
    isActive: newStatus 
  });
});
