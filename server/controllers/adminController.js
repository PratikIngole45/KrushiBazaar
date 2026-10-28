import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import CropListing from '../models/CropListing.js';
import Transaction from '../models/Transaction.js';
import Order from '../models/Order.js';
import FarmerProfile from '../models/FarmerProfile.js';
import BuyerProfile from '../models/BuyerProfile.js';
import Announcement from '../models/Announcement.js';
import Dispute from '../models/Dispute.js';
import Scheme from '../models/Scheme.js';
import SupportTicket from '../models/SupportTicket.js';

// @desc    Get overall system statistics
// @route   GET /api/admin/stats
// @access  Private/Admin
export const getSystemStats = asyncHandler(async (req, res) => {
  const totalFarmers = await User.countDocuments({ role: 'farmer' });
  // Industry comes under Buyer role as requested
  const totalBuyers = await User.countDocuments({ role: { $in: ['buyer', 'industry'] } });
  const totalSocieties = await User.countDocuments({ role: 'society' });
  const activeListings = await CropListing.countDocuments({ status: { $in: ['listed', 'published', 'active'] } });
  
  // Aggregate total transaction volume
  const volumeResult = await Order.aggregate([
    { $match: { status: { $in: ['delivered', 'buyer_paid_society', 'completed', 'paid'] } } },
    { $group: { _id: null, totalVolume: { $sum: '$totalPrice' }, totalOrders: { $sum: 1 } } }
  ]);
  
  const totalVolume = volumeResult.length > 0 ? volumeResult[0].totalVolume : 0;
  const totalTradedOrders = volumeResult.length > 0 ? volumeResult[0].totalOrders : 0;

  // Pending moderation items for admin
  const pendingTickets = await SupportTicket.countDocuments({ status: 'Open' });
  const pendingDisputes = await Dispute.countDocuments({ status: { $in: ['pending', 'investigating'] } });

  // Aggregate user growth by month (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  
  const userGrowth = await User.aggregate([
    { $match: { createdAt: { $gte: sixMonthsAgo } } },
    { $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
        count: { $sum: 1 }
    }},
    { $sort: { _id: 1 } }
  ]);
  const userGrowthChart = userGrowth.map(u => ({ month: u._id, users: u.count }));

  // Aggregate transaction volume by month
  const volumeGrowth = await Order.aggregate([
    { $match: { status: { $in: ['delivered', 'buyer_paid_society', 'completed', 'paid'] }, createdAt: { $gte: sixMonthsAgo } } },
    { $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
        volume: { $sum: '$totalPrice' }
    }},
    { $sort: { _id: 1 } }
  ]);
  const volumeChart = volumeGrowth.map(v => ({ month: v._id, volume: v.volume }));

  // Aggregate active listings by crop category
  const cropCats = await CropListing.aggregate([
    { $match: { status: { $in: ['listed', 'published', 'active'] } } },
    { $group: {
        _id: '$cropCategory',
        count: { $sum: 1 }
    }}
  ]);
  const cropChart = cropCats.map(c => ({ name: c._id || 'General Crops', value: c.count }));

  // Fetch detailed drilldown records for instant UI modal display
  const usersList = await User.find({ role: { $in: ['farmer', 'buyer', 'industry', 'society'] } })
    .select('name email phone role district state isActive createdAt')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  const listingsList = await CropListing.find({ status: { $in: ['listed', 'published', 'active'] } })
    .select('cropName cropCategory cropVariety quantity unit askingPrice expectedPrice qualityGrade isOrganic pickupLocation status createdAt')
    .populate('userId', 'name phone')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  const ordersList = await Order.find({ status: { $in: ['delivered', 'buyer_paid_society', 'completed', 'paid', 'confirmed', 'shipped', 'society_paid_farmer', 'in_transit', 'placed'] } })
    .select('orderNumber cropName quantity unit totalPrice status paymentStatus paymentMethod deliveryType createdAt farmerUserId buyerId societyId cropListingId')
    .populate('farmerUserId', 'name district')
    .populate('buyerId', 'name district')
    .populate('societyId', 'name district')
    .populate('cropListingId', 'cropName')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  const ticketsList = await SupportTicket.find({ status: 'Open' })
    .populate('user', 'name email role')
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  res.json({
    totalUsers: totalFarmers + totalBuyers + totalSocieties,
    totalFarmers,
    totalBuyers,
    totalSocieties,
    activeListings,
    totalVolume,
    totalTradedOrders,
    pendingTickets,
    pendingDisputes,
    charts: {
      userGrowth: userGrowthChart,
      volumeGrowth: volumeChart,
      cropCategories: cropChart
    },
    drilldown: {
      users: usersList,
      listings: listingsList,
      orders: ordersList,
      tickets: ticketsList
    }
  });
});

// @desc    Get all users with basic filtering
// @route   GET /api/admin/users
// @access  Private/Admin
export const getUsers = asyncHandler(async (req, res) => {
  const { role } = req.query;
  const query = role ? { role } : { role: { $in: ['farmer', 'buyer', 'society', 'industry'] } };
  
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

// @desc    Get all crop listings for moderation
// @route   GET /api/admin/listings
// @access  Private/Admin
export const getListings = asyncHandler(async (req, res) => {
  const listings = await CropListing.find({})
    .populate('farmer', 'name krushiId mobileNumber')
    .sort({ createdAt: -1 });
  res.json(listings);
});

// @desc    Update crop listing status
// @route   PUT /api/admin/listings/:id/status
// @access  Private/Admin
export const updateListingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const listing = await CropListing.findById(req.params.id);

  if (listing) {
    listing.status = status;
    const updatedListing = await listing.save();
    res.json(updatedListing);
  } else {
    res.status(404);
    throw new Error('Listing not found');
  }
});

// @desc    Create a new global announcement
// @route   POST /api/admin/announcements
// @access  Private/Admin
export const createAnnouncement = asyncHandler(async (req, res) => {
  const { title, message, targetRole, type, expiresInHours } = req.body;

  if (!title || !message) {
    res.status(400);
    throw new Error('Please provide title and message for the announcement');
  }

  let expiresAt = undefined;
  if (expiresInHours) {
    expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + parseInt(expiresInHours));
  }

  const announcement = await Announcement.create({
    title,
    message,
    targetRole: targetRole || 'all',
    type: type || 'info',
    createdBy: req.user._id,
    ...(expiresAt && { expiresAt })
  });

  res.status(201).json(announcement);
});

// @desc    Get all announcements
// @route   GET /api/admin/announcements
// @access  Private/Admin
export const getAdminAnnouncements = asyncHandler(async (req, res) => {
  const announcements = await Announcement.find({}).sort({ createdAt: -1 });
  res.json(announcements);
});

// @desc    Update an announcement
// @route   PUT /api/admin/announcements/:id
// @access  Private/Admin
export const updateAnnouncement = asyncHandler(async (req, res) => {
  const { title, message, targetRole, type, expiresInHours } = req.body;
  const announcement = await Announcement.findById(req.params.id);

  if (announcement) {
    announcement.title = title || announcement.title;
    announcement.message = message || announcement.message;
    announcement.targetRole = targetRole || announcement.targetRole;
    announcement.type = type || announcement.type;
    
    if (expiresInHours) {
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + parseInt(expiresInHours));
      announcement.expiresAt = expiresAt;
    } else if (expiresInHours === 0 || expiresInHours === '0') {
      announcement.expiresAt = undefined; // Remove expiration
    }

    const updatedAnnouncement = await announcement.save();
    res.json(updatedAnnouncement);
  } else {
    res.status(404);
    throw new Error('Announcement not found');
  }
});

// @desc    Delete an announcement
// @route   DELETE /api/admin/announcements/:id
// @access  Private/Admin
export const deleteAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.findById(req.params.id);

  if (announcement) {
    await announcement.deleteOne();
    res.json({ message: 'Announcement removed' });
  } else {
    res.status(404);
    throw new Error('Announcement not found');
  }
});

// @desc    Get all disputes
// @route   GET /api/admin/disputes
// @access  Private/Admin
export const getDisputes = asyncHandler(async (req, res) => {
  const disputes = await Dispute.find({})
    .populate('transaction')
    .populate('raisedBy', 'name krushiId role mobileNumber')
    .populate('against', 'name krushiId role mobileNumber')
    .sort({ createdAt: -1 });
  res.json(disputes);
});

// @desc    Resolve a dispute
// @route   PUT /api/admin/disputes/:id/resolve
// @access  Private/Admin
export const resolveDispute = asyncHandler(async (req, res) => {
  const { status, adminNotes } = req.body;
  const dispute = await Dispute.findById(req.params.id).populate('transaction');

  if (!dispute) {
    res.status(404);
    throw new Error('Dispute not found');
  }

  dispute.status = status;
  if (adminNotes) dispute.adminNotes = adminNotes;
  await dispute.save();

  // If the dispute implies a resolution on the transaction, we could update it here.
  // E.g., if resolved_refunded, maybe mark the transaction as refunded.
  if (status === 'resolved_refunded' && dispute.transaction) {
    dispute.transaction.status = 'failed'; // Simplification for refund
    await dispute.transaction.save();
  }

  res.json(dispute);
});

// @desc    Get all schemes (admin view)
// @route   GET /api/admin/schemes
// @access  Private/Admin
export const getAdminSchemes = asyncHandler(async (req, res) => {
  const schemes = await Scheme.find({}).sort({ createdAt: -1 });
  res.json(schemes);
});

// @desc    Create a new scheme
// @route   POST /api/admin/schemes
// @access  Private/Admin
export const createScheme = asyncHandler(async (req, res) => {
  const { title, description, category, eligibility, benefits, applicationLink, isActive } = req.body;
  
  const scheme = await Scheme.create({
    title, description, category, eligibility, benefits, applicationLink, isActive
  });
  
  res.status(201).json(scheme);
});

// @desc    Update a scheme
// @route   PUT /api/admin/schemes/:id
// @access  Private/Admin
export const updateScheme = asyncHandler(async (req, res) => {
  const scheme = await Scheme.findById(req.params.id);
  
  if (scheme) {
    scheme.title = req.body.title || scheme.title;
    scheme.description = req.body.description || scheme.description;
    scheme.category = req.body.category || scheme.category;
    scheme.eligibility = req.body.eligibility || scheme.eligibility;
    scheme.benefits = req.body.benefits || scheme.benefits;
    scheme.applicationLink = req.body.applicationLink !== undefined ? req.body.applicationLink : scheme.applicationLink;
    scheme.isActive = req.body.isActive !== undefined ? req.body.isActive : scheme.isActive;
    
    const updatedScheme = await scheme.save();
    res.json(updatedScheme);
  } else {
    res.status(404);
    throw new Error('Scheme not found');
  }
});

// @desc    Delete a scheme
// @route   DELETE /api/admin/schemes/:id
// @access  Private/Admin
export const deleteScheme = asyncHandler(async (req, res) => {
  const scheme = await Scheme.findById(req.params.id);
  
  if (scheme) {
    await scheme.deleteOne();
    res.json({ message: 'Scheme removed' });
  } else {
    res.status(404);
    throw new Error('Scheme not found');
  }
});
