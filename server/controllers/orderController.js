import asyncHandler from 'express-async-handler';
import Order from '../models/Order.js';
import CropListing from '../models/CropListing.js';
import FarmerProfile from '../models/FarmerProfile.js';
import { createNotification } from './notificationController.js';

// @desc    Buyer places a new order
// @route   POST /api/orders
// @access  Private/Buyer
export const placeOrder = asyncHandler(async (req, res) => {
  const { 
    cropListingId, quantity, unit, totalPrice,
    deliveryType, deliveryAddress, state, district, taluka, pincode,
    preferredDeliveryDate, receiverName, receiverMobile, specialInstructions, paymentMethod
  } = req.body;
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
    totalPrice,
    deliveryType,
    deliveryAddress,
    state,
    district,
    taluka,
    pincode,
    preferredDeliveryDate: preferredDeliveryDate || undefined,
    receiverName,
    receiverMobile,
    specialInstructions,
    paymentMethod
  });

  // Deduct quantity from listing
  listing.quantity -= quantity;
  if (listing.quantity <= 0) {
    listing.status = 'sold';
  }
  await listing.save();

  // Fetch populated order for emitting
  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'name mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    });

  // Emit to society and buyer
  if (populatedOrder) {
    if (populatedOrder.societyId) req.app.get('io').to(populatedOrder.societyId.toString()).emit('new_order', populatedOrder);
    if (populatedOrder.buyerId) req.app.get('io').to(populatedOrder.buyerId._id.toString()).emit('new_order', populatedOrder);
    
    // Create notifications
    const buyerName = populatedOrder.buyerId?.name || 'A buyer';
    await createNotification(
      listing.userId,
      'order_placed',
      'Crop Ordered',
      `Your listing for ${listing.cropName} has received a new order of ${quantity} ${unit} from ${buyerName}.`,
      '/farmer/orders'
    );
    
    await createNotification(
      populatedOrder.societyId,
      'order_placed',
      'New Order Received',
      `A buyer has placed an order for ${quantity} ${unit} of ${listing.cropName}.`,
      '/society/orders'
    );
  }

  res.status(201).json(order);
});

// @desc    Get orders for a society
// @route   GET /api/orders/society
// @access  Private/Society
export const getSocietyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ societyId: req.user._id })
    .populate('buyerId', 'name mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    })
    .sort({ createdAt: -1 });
  res.json(orders);
});

// @desc    Get orders for a buyer
// @route   GET /api/orders/buyer
// @access  Private/Buyer
export const getBuyerOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ buyerId: req.user._id })
    .populate('societyId', 'name mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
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
    .populate('buyerId', 'name mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    });

  // Emit updates
  if (populatedOrder) {
    if (populatedOrder.buyerId) req.app.get('io').to(populatedOrder.buyerId._id.toString()).emit('order_updated', populatedOrder);
    if (populatedOrder.societyId) req.app.get('io').to(populatedOrder.societyId.toString()).emit('order_updated', populatedOrder);
    
    // Notifications
    const readableStatus = status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    
    await createNotification(
      populatedOrder.buyerId._id,
      'order_update',
      'Order Status Updated',
      `Your order for ${populatedOrder.cropListingId?.cropName || 'crop'} is now: ${readableStatus}.`,
      '/buyer/orders'
    );
    
    if (populatedOrder.cropListingId?.userId) {
      await createNotification(
        populatedOrder.cropListingId.userId,
        'order_update',
        'Crop Order Status',
        `The order for your ${populatedOrder.cropListingId.cropName} is now: ${readableStatus}.`,
        '/farmer/orders'
      );
    }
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
    
    // Notify Society
    await createNotification(
      order.societyId,
      'payment_received',
      'Payment Received',
      `You received payment for Order #${order._id.toString().slice(-6)}.`,
      '/society/orders'
    );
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
      
      // Notify Farmer
      await createNotification(
        listing.userId,
        'payment_received',
        'Payment Received',
        `Society has released payment for your sold ${listing.cropName}.`,
        '/farmer/orders'
      );
    }
  }

  await order.save();

  // Fetch populated order for emitting
  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'name mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    });

  // Emit updates
  if (populatedOrder) {
    if (populatedOrder.buyerId) req.app.get('io').to(populatedOrder.buyerId._id.toString()).emit('order_updated', populatedOrder);
    if (populatedOrder.societyId) req.app.get('io').to(populatedOrder.societyId.toString()).emit('order_updated', populatedOrder);
  }

  res.json(order);
});

// @desc    Get order details for public tracking page
// @route   GET /api/orders/:id/track
// @access  Public
export const getOrderForTracking = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('societyId', 'name district state')
    .populate('buyerId', 'name')
    .populate('cropListingId', 'cropName cropCategory qualityGrade');

  if (order) {
    // Return only non-sensitive fields
    res.status(200).json({
      _id: order._id,
      status: order.status,
      quantity: order.quantity,
      unit: order.unit,
      createdAt: order.createdAt,
      cropListing: order.cropListingId,
      society: order.societyId,
      buyer: { name: order.buyerId?.name || 'Buyer' },
      transportationDetails: order.transportationDetails,
      deliveryAddress: order.deliveryAddress,
      district: order.district,
      state: order.state
    });
  } else {
    res.status(404);
    throw new Error('Order not found');
  }
});
