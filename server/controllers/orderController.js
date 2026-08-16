import asyncHandler from 'express-async-handler';
import Order from '../models/Order.js';
import CropListing from '../models/CropListing.js';
import FarmerProfile from '../models/FarmerProfile.js';

// @desc    Buyer places a new order
// @route   POST /api/orders
// @access  Private/Buyer
export const placeOrder = asyncHandler(async (req, res) => {
  const { cropListingId, quantity, unit, totalPrice } = req.body;
  const listing = await CropListing.findById(cropListingId);
  
  if (!listing) { res.status(404); throw new Error('Listing not found'); }
  if (listing.status !== 'published') { res.status(400); throw new Error('Listing is not available for purchase'); }
  
  if (quantity > listing.quantity) {
    res.status(400);
    throw new Error(`Only ${listing.quantity} ${listing.unit} available`);
  }

  const order = await Order.create({
    buyerId: req.user._id,
    societyId: listing.societyId,
    cropListingId,
    quantity,
    unit,
    totalPrice
  });

  // Deduct quantity from listing
  listing.quantity -= quantity;
  if (listing.quantity <= 0) {
    listing.status = 'sold';
  }
  await listing.save();

  // Fetch populated order for emitting
  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'fullName contactNumber companyName')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName contactNumber' }
    });

  // Emit to society and buyer
  if (populatedOrder) {
    if (populatedOrder.societyId) req.app.get('io').to(populatedOrder.societyId.toString()).emit('new_order', populatedOrder);
    if (populatedOrder.buyerId) req.app.get('io').to(populatedOrder.buyerId._id.toString()).emit('new_order', populatedOrder);
  }

  res.status(201).json(order);
});

// @desc    Get orders for a society
// @route   GET /api/orders/society
// @access  Private/Society
export const getSocietyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ societyId: req.user._id })
    .populate('buyerId', 'fullName contactNumber companyName')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName contactNumber' }
    })
    .sort({ createdAt: -1 });
  res.json(orders);
});

// @desc    Get orders for a buyer
// @route   GET /api/orders/buyer
// @access  Private/Buyer
export const getBuyerOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ buyerId: req.user._id })
    .populate('societyId', 'fullName contactNumber companyName')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName contactNumber' }
    })
    .sort({ createdAt: -1 });
  res.json(orders);
});

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Society
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, transportationDetails } = req.body;
  const order = await Order.findById(req.params.id);
  
  if (!order) { res.status(404); throw new Error('Order not found'); }
  
  order.status = status;
  if (transportationDetails) {
    order.transportationDetails = transportationDetails;
  }
  
  await order.save();
  
  // Fetch populated order for emitting
  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'fullName contactNumber companyName')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName contactNumber' }
    });

  // Emit updates
  if (populatedOrder) {
    if (populatedOrder.buyerId) req.app.get('io').to(populatedOrder.buyerId._id.toString()).emit('order_updated', populatedOrder);
    if (populatedOrder.societyId) req.app.get('io').to(populatedOrder.societyId.toString()).emit('order_updated', populatedOrder);
  }

  res.json(order);
});

// @desc    Process payments (Buyer->Society or Society->Farmer)
// @route   PUT /api/orders/:id/payment
// @access  Private/Society
export const processPayment = asyncHandler(async (req, res) => {
  const { paymentType } = req.body; // 'buyerToSociety' or 'societyToFarmer'
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }

  if (paymentType === 'buyerToSociety') {
    order.paymentDetails.buyerToSocietyStatus = 'completed';
    order.paymentDetails.buyerToSocietyDate = new Date();
    order.status = 'buyer_paid_society';
  } else if (paymentType === 'societyToFarmer') {
    order.paymentDetails.societyToFarmerStatus = 'completed';
    order.paymentDetails.societyToFarmerDate = new Date();
    order.status = 'completed';
    
    // Also mark the original crop listing as sold
    const listing = await CropListing.findById(order.cropListingId);
    if (listing) {
      listing.status = 'sold';
      listing.soldTo = order.buyerId;
      listing.soldPrice = order.totalPrice;
      listing.soldDate = new Date();
      await listing.save();
      
      // Emit listing updated to Farmer and Society
      req.app.get('io').to(listing.userId.toString()).emit('listing_updated', listing);
      req.app.get('io').to(listing.societyId.toString()).emit('listing_updated', listing);
    }
  }

  await order.save();

  // Fetch populated order for emitting
  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'fullName contactNumber companyName')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName contactNumber' }
    });

  // Emit updates
  if (populatedOrder) {
    if (populatedOrder.buyerId) req.app.get('io').to(populatedOrder.buyerId._id.toString()).emit('order_updated', populatedOrder);
    if (populatedOrder.societyId) req.app.get('io').to(populatedOrder.societyId.toString()).emit('order_updated', populatedOrder);
  }

  res.json(order);
});
