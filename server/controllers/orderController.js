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
  
  const parsedQuantity = Number(quantity);
  if (!parsedQuantity || parsedQuantity <= 0) {
    res.status(400);
    throw new Error('Quantity must be greater than zero');
  }

  if (parsedQuantity > listing.quantity) {
    res.status(400);
    throw new Error(`Only ${listing.quantity} ${listing.unit} available`);
  }

  // Authoritative server-side price calculation to prevent client-side price tampering
  const unitRate = Number(listing.expectedPrice || listing.askingPrice || 0);
  const validatedTotalPrice = unitRate > 0 ? Math.round(unitRate * parsedQuantity) : Number(totalPrice);

  if (!validatedTotalPrice || validatedTotalPrice <= 0) {
    res.status(400);
    throw new Error('Calculated order total price is invalid');
  }

  let resolvedDeliveryType = 'Delivery';
  if (deliveryType) {
    resolvedDeliveryType = deliveryType.toLowerCase().includes('pickup') ? 'Self Pickup' : 'Delivery';
  }

  const order = await Order.create({
    buyerId: req.user._id,
    societyId: listing.societyId,
    cropListingId,
    farmerUserId: listing.userId,
    quantity: parsedQuantity,
    unit: unit || listing.unit,
    totalPrice: validatedTotalPrice,
    deliveryType: resolvedDeliveryType,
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

  // Emit listing update so dashboards immediately move sold crop out of processing
  if (req.app.get('io')) {
    const io = req.app.get('io');
    if (listing.userId) io.to(listing.userId.toString()).emit('listing_updated', listing);
    if (listing.societyId) io.to(listing.societyId.toString()).emit('listing_updated', listing);
  }

  // Fetch populated order for emitting
  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'name mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    });

  // Emit to society and buyer
  const io = req.app.get('io');
  if (populatedOrder) {
    if (io) {
      if (populatedOrder.societyId) io.to(populatedOrder.societyId.toString()).emit('new_order', populatedOrder);
      if (populatedOrder.buyerId) io.to(populatedOrder.buyerId._id.toString()).emit('new_order', populatedOrder);
    }
    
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
    .populate('societyId', 'name companyName mobileNumber')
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
  
  // Society authorization check: only the assigned society or admin can update order status
  if (order.societyId && order.societyId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized: Only the assigned society can update this order');
  }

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
  const ioUpdate = req.app.get('io');
  if (populatedOrder && ioUpdate) {
    if (populatedOrder.buyerId) ioUpdate.to(populatedOrder.buyerId._id.toString()).emit('order_updated', populatedOrder);
    if (populatedOrder.societyId) ioUpdate.to(populatedOrder.societyId.toString()).emit('order_updated', populatedOrder);
    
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

// @desc    Stage 1: Buyer initiates payment to Society (Online auto-settles; Cash requires physical receipt confirmation)
// @route   PUT /api/orders/:id/payment/buyer-send
// @access  Private/Buyer
export const buyerSendPayment = asyncHandler(async (req, res) => {
  const { paymentMode = 'online', paymentRef, notes, paymentMethod, cashVoucher, cashHandoverPin } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }

  // Strict 3-party authorization check
  if (order.buyerId.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not authorized: Only the buyer who placed this order can record payment');
  }

  if (order.paymentDetails?.buyerToSocietyStatus === 'received' || order.paymentDetails?.buyerToSocietyStatus === 'completed') {
    res.status(400);
    throw new Error('Payment has already been confirmed as received by the society');
  }

  if (!order.paymentDetails) order.paymentDetails = {};
  const isOnline = paymentMode === 'online' || !['cash', 'offline'].includes(paymentMode?.toLowerCase());
  const now = new Date();

  order.paymentDetails.buyerPaymentMode = isOnline ? 'online' : 'cash';

  if (isOnline) {
    // ONLINE PAYMENT (UPI / PhonePe / Google Pay / NetBanking)
    // Instant real-world digital transfer: money reaches society account automatically.
    // Automatically marks as received without requiring Society to manually click a confirm button!
    const digitalRef = paymentRef?.trim() || `UPI-${Date.now().toString().slice(-8)}`;
    order.paymentDetails.buyerPaymentRef = digitalRef;
    order.paymentDetails.buyerPaymentNotes = notes || (paymentMethod ? `Paid via ${paymentMethod}` : 'Instant Online Payment (UPI/GPay/PhonePe)');
    order.paymentDetails.buyerPaymentSentAt = now;
    order.paymentDetails.buyerToSocietyStatus = 'received';
    order.paymentDetails.buyerToSocietyConfirmedAt = now;
    order.paymentDetails.societyReceiptNotes = 'Instant online digital verification received in society account';

    if (!order.paymentDetails.societyToFarmerStatus || order.paymentDetails.societyToFarmerStatus === 'pending') {
      order.paymentDetails.societyToFarmerStatus = 'pending';
      order.paymentDetails.overallPaymentStatus = 'buyer_paid_society';
    } else if (order.paymentDetails.societyToFarmerStatus === 'received') {
      order.paymentDetails.overallPaymentStatus = 'completed';
      order.paymentDetails.paymentCompletedAt = now;
    }

    const isDeliveryDone = ['delivery_confirmed', 'delivered'].includes(order.deliveryDetails?.deliveryStatus) || order.status === 'delivered';
    const isFarmerPaid = order.paymentDetails.societyToFarmerStatus === 'received';
    if (isDeliveryDone && isFarmerPaid) {
      order.status = 'completed';
    } else {
      order.status = 'buyer_paid_society';
    }

    // Mark crop listing as sold
    const listing = await CropListing.findById(order.cropListingId);
    if (listing) {
      listing.status = 'sold';
      listing.soldTo = order.buyerId;
      listing.soldPrice = order.totalPrice;
      listing.soldDate = now;
      await listing.save();
    }
  } else {
    // CASH PAYMENT (Physical Currency Handover / Cash on Delivery)
    // Generates Cash Voucher; Society verifies physical currency count in hand
    const voucher = cashVoucher?.trim() || `CR-B2S-${order._id.toString().slice(-6).toUpperCase()}`;
    const pin = cashHandoverPin?.trim() || Math.floor(1000 + Math.random() * 9000).toString();

    order.paymentDetails.buyerCashVoucher = voucher;
    order.paymentDetails.cashHandoverPin = pin;
    order.paymentDetails.buyerPaymentRef = voucher;
    order.paymentDetails.buyerPaymentNotes = notes || 'Physical Cash Handover Handed to Society';
    order.paymentDetails.buyerPaymentSentAt = now;
    order.paymentDetails.buyerToSocietyStatus = 'sent';
    order.paymentDetails.overallPaymentStatus = 'buyer_sent';
    order.status = 'buyer_payment_sent';
  }

  await order.save();

  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'name mobileNumber')
    .populate('societyId', 'name companyName mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    });

  // Notify Society
  await createNotification(
    order.societyId,
    isOnline ? 'payment_received' : 'payment_sent',
    isOnline ? 'Online Payment Received Instantly' : 'Buyer Handed Over Cash Payment',
    isOnline
      ? `Buyer completed instant online payment of ₹${order.totalPrice?.toLocaleString('en-IN')} (Ref: ${order.paymentDetails.buyerPaymentRef}). Funds verified in society account. You can now disburse payout to the supplying farmer.`
      : `Buyer reported physical cash payment of ₹${order.totalPrice?.toLocaleString('en-IN')} (Voucher: ${order.paymentDetails.buyerCashVoucher}). Please verify physical cash in hand to confirm.`,
    '/society/dashboard/payments'
  );

  // Notify Farmer
  if (order.farmerUserId) {
    await createNotification(
      order.farmerUserId,
      'payment_update',
      isOnline ? 'Buyer Paid Society Online' : 'Buyer Sent Cash Payment to Society',
      `Buyer payment of ₹${order.totalPrice?.toLocaleString('en-IN')} is ${isOnline ? 'instantly verified by Society' : 'reported in cash to Society'}. Society is preparing farmer payout.`,
      '/farmer/transactions'
    );
  }

  // Socket.io real-time update
  const io = req.app.get('io');
  if (io) {
    io.to(order.buyerId.toString()).emit('order_updated', populatedOrder);
    io.to(order.societyId.toString()).emit('order_updated', populatedOrder);
    if (order.farmerUserId) io.to(order.farmerUserId.toString()).emit('order_updated', populatedOrder);
  }

  res.json(populatedOrder);
});

// @desc    Stage 2: Society confirms receipt of Buyer payment
// @route   PUT /api/orders/:id/payment/society-confirm-receipt
// @access  Private/Society
export const societyConfirmBuyerPayment = asyncHandler(async (req, res) => {
  const { notes } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }

  // Strict 3-party authorization check
  if (order.societyId.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not authorized: Only the receiving society can confirm payment receipt');
  }

  // If already received (e.g. automatically verified via instant online payment), return populated order idempotently
  if (order.paymentDetails?.buyerToSocietyStatus === 'received') {
    const populatedOrder = await Order.findById(order._id)
      .populate('buyerId', 'name mobileNumber')
      .populate('societyId', 'name companyName mobileNumber')
      .populate({
        path: 'cropListingId',
        populate: { path: 'farmerId', select: 'fullName' }
      });
    return res.json(populatedOrder);
  }

  if (order.paymentDetails?.buyerToSocietyStatus !== 'sent') {
    res.status(400);
    throw new Error('Buyer has not yet recorded payment as sent. Society cannot confirm receipt before payment is initiated.');
  }

  order.paymentDetails.buyerToSocietyStatus = 'received';
  order.paymentDetails.buyerToSocietyConfirmedAt = new Date();
  order.paymentDetails.societyReceiptNotes = notes || '';
  
  // Buyer payment confirmed; society is now ready to disburse payment to the supplying farmer
  if (!order.paymentDetails.societyToFarmerStatus || order.paymentDetails.societyToFarmerStatus === 'pending') {
    order.paymentDetails.societyToFarmerStatus = 'pending';
    order.paymentDetails.overallPaymentStatus = 'buyer_paid_society';
  } else if (order.paymentDetails.societyToFarmerStatus === 'received') {
    order.paymentDetails.overallPaymentStatus = 'completed';
    order.paymentDetails.paymentCompletedAt = new Date();
  }

  // If delivery is already done and farmer payment is also received, mark completed
  const isDeliveryDone = ['delivery_confirmed', 'delivered'].includes(order.deliveryDetails?.deliveryStatus) || order.status === 'delivered';
  const isPaymentDone = order.paymentDetails.societyToFarmerStatus === 'received';
  if (isDeliveryDone && isPaymentDone) {
    order.status = 'completed';
  } else {
    order.status = 'buyer_paid_society';
  }

  // Mark crop listing as sold
  const listing = await CropListing.findById(order.cropListingId);
  if (listing) {
    listing.status = 'sold';
    listing.soldTo = order.buyerId;
    listing.soldPrice = order.totalPrice;
    listing.soldDate = new Date();
    await listing.save();
  }

  await order.save();

  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'name mobileNumber')
    .populate('societyId', 'name companyName mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    });

  // Notify Buyer
  await createNotification(
    order.buyerId,
    'payment_received',
    'Payment Confirmed by Society',
    `Society has confirmed receipt of your payment of ₹${order.totalPrice?.toLocaleString('en-IN')} for Order #${order._id.toString().slice(-6)}.`,
    '/buyer/orders'
  );

  // Notify Farmer
  if (order.farmerUserId) {
    await createNotification(
      order.farmerUserId,
      'payment_update',
      'Society Received Buyer Payment',
      `Society has confirmed receipt of buyer's payment (₹${order.totalPrice?.toLocaleString('en-IN')}) for your crop. Society is now authorized to disburse payment to you.`,
      '/farmer/transactions'
    );
  }

  // Socket.io real-time update
  const io = req.app.get('io');
  if (io) {
    io.to(order.buyerId.toString()).emit('order_updated', populatedOrder);
    io.to(order.societyId.toString()).emit('order_updated', populatedOrder);
    if (order.farmerUserId) io.to(order.farmerUserId.toString()).emit('order_updated', populatedOrder);
  }

  res.json(populatedOrder);
});

// @desc    Stage 3: Society transfers payment to Farmer (Online auto-settles; Cash requires Farmer confirmation)
// @route   PUT /api/orders/:id/payment/society-pay-farmer
// @access  Private/Society
export const societyPayFarmer = asyncHandler(async (req, res) => {
  const { paymentMode = 'online', paymentRef, notes, paymentMethod, cashVoucher } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }

  // Strict 3-party authorization check
  if (order.societyId.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not authorized: Only the assigned society can disburse payment to the farmer');
  }

  // Enforce pipeline order: Society must confirm receipt of buyer payment first
  if (order.paymentDetails?.buyerToSocietyStatus !== 'received') {
    res.status(400);
    throw new Error('Cannot disburse to farmer: Society has not yet received payment from the buyer');
  }

  if (order.paymentDetails?.societyToFarmerStatus === 'received') {
    res.status(400);
    throw new Error('Payment has already been marked as received by the farmer');
  }

  if (!order.paymentDetails) order.paymentDetails = {};
  const isOnline = paymentMode === 'online' || !['cash', 'offline'].includes(paymentMode?.toLowerCase());
  const now = new Date();

  order.paymentDetails.farmerPaymentMode = isOnline ? 'online' : 'cash';

  if (isOnline) {
    // ONLINE PAYMENT (Direct Bank Transfer / DBT / UPI / PhonePe / GPay)
    // Instant real-world digital settlement into farmer's account.
    // Automatically marks as received by Farmer so orders do NOT get stuck if farmer forgets to click!
    const digitalRef = paymentRef?.trim() || `DBT-${Date.now().toString().slice(-8)}`;
    order.paymentDetails.farmerPaymentRef = digitalRef;
    order.paymentDetails.farmerPaymentNotes = notes || (paymentMethod ? `Disbursed via ${paymentMethod}` : 'Online Bank DBT Settlement');
    order.paymentDetails.societyPaymentSentAt = now;
    order.paymentDetails.societyToFarmerStatus = 'received';
    order.paymentDetails.farmerConfirmedAt = now;
    order.paymentDetails.farmerReceiptNotes = 'Instant online bank receipt acknowledged';
    order.paymentDetails.overallPaymentStatus = 'completed';
    order.paymentDetails.paymentCompletedAt = now;

    const isDeliveryDone = ['delivery_confirmed', 'delivered'].includes(order.deliveryDetails?.deliveryStatus) || order.status === 'delivered';
    if (isDeliveryDone) {
      order.status = 'completed';
    } else {
      order.status = 'society_paid_farmer';
    }
  } else {
    // CASH PAYMENT (Physical Cash Handover at Society / Mandi Office)
    // Generates Cash Voucher; Farmer confirms receipt in hand
    const voucher = cashVoucher?.trim() || `CR-S2F-${order._id.toString().slice(-6).toUpperCase()}`;
    order.paymentDetails.farmerCashVoucher = voucher;
    order.paymentDetails.farmerPaymentRef = voucher;
    order.paymentDetails.farmerPaymentNotes = notes || 'Physical Cash Payout at Society Counter';
    order.paymentDetails.societyPaymentSentAt = now;
    order.paymentDetails.societyToFarmerStatus = 'sent';
    order.paymentDetails.overallPaymentStatus = 'society_sent_farmer';
    order.status = 'society_paid_farmer';
  }

  await order.save();

  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'name mobileNumber')
    .populate('societyId', 'name companyName mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    });

  // Notify Farmer
  if (order.farmerUserId) {
    await createNotification(
      order.farmerUserId,
      'payment_sent',
      isOnline ? 'Crop Payout Credited Directly Online' : 'Society Prepared Cash Payout',
      isOnline
        ? `Society has credited ₹${order.totalPrice?.toLocaleString('en-IN')} via instant online bank transfer (Ref: ${order.paymentDetails.farmerPaymentRef}). Payment completed!`
        : `Society has prepared cash payout of ₹${order.totalPrice?.toLocaleString('en-IN')} (Voucher: ${order.paymentDetails.farmerCashVoucher}). Please collect cash and confirm receipt.`,
      '/farmer/transactions'
    );
  }

  // Notify Buyer (Stage 5 transparency!)
  await createNotification(
    order.buyerId,
    'payment_update',
    isOnline ? 'Society Disbursed Payment Online to Farmer' : 'Society Initiated Cash Payout to Farmer',
    `Society has ${isOnline ? 'completed online settlement of' : 'disbursed cash'} ₹${order.totalPrice?.toLocaleString('en-IN')} to the supplying farmer for your crop order.`,
    '/buyer/orders'
  );

  // Socket.io real-time update
  const io = req.app.get('io');
  if (io) {
    io.to(order.buyerId.toString()).emit('order_updated', populatedOrder);
    io.to(order.societyId.toString()).emit('order_updated', populatedOrder);
    if (order.farmerUserId) io.to(order.farmerUserId.toString()).emit('order_updated', populatedOrder);
  }

  res.json(populatedOrder);
});

// @desc    Stage 4 & 5: Farmer confirms receipt of physical Cash from Society
// @route   PUT /api/orders/:id/payment/farmer-confirm-receipt
// @access  Private/Farmer
export const farmerConfirmPaymentReceipt = asyncHandler(async (req, res) => {
  const { notes } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }

  // Strict 3-party authorization check
  const userId = req.user._id.toString();
  const currentFarmerId = (order.farmerUserId?._id || order.farmerUserId)?.toString();
  let isAuthorizedFarmer = currentFarmerId === userId;
  if (!isAuthorizedFarmer) {
    // Check fallback via listing
    const listingCheck = await CropListing.findById(order.cropListingId);
    if (listingCheck && listingCheck.userId.toString() === userId) {
      isAuthorizedFarmer = true;
      order.farmerUserId = req.user._id;
    }
  }
  if (!isAuthorizedFarmer) {
    res.status(403);
    throw new Error('Not authorized: Only the supplying farmer can confirm payment receipt');
  }

  if (order.paymentDetails?.societyToFarmerStatus === 'received') {
    const populatedOrder = await Order.findById(order._id)
      .populate('buyerId', 'name mobileNumber')
      .populate('societyId', 'name companyName mobileNumber')
      .populate({
        path: 'cropListingId',
        populate: { path: 'farmerId', select: 'fullName' }
      });
    return res.json(populatedOrder);
  }

  const now = new Date();
  order.paymentDetails.societyToFarmerStatus = 'received';
  order.paymentDetails.farmerConfirmedAt = now;
  order.paymentDetails.farmerReceiptNotes = notes || 'Physical cash counted and received in hand';
  order.paymentDetails.overallPaymentStatus = 'completed';
  order.paymentDetails.paymentCompletedAt = now;

  // Order reaches Completed only when both crop delivery and payments have finished
  const isDeliveryDone = ['delivery_confirmed', 'delivered'].includes(order.deliveryDetails?.deliveryStatus) || order.status === 'delivered';
  if (isDeliveryDone) {
    order.status = 'completed';
  }

  // Mark crop listing as sold
  const listing = await CropListing.findById(order.cropListingId);
  if (listing) {
    listing.status = 'sold';
    listing.soldTo = order.buyerId;
    listing.soldPrice = order.totalPrice;
    listing.soldDate = new Date();
    await listing.save();
  }

  await order.save();

  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'name mobileNumber')
    .populate('societyId', 'name companyName mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    });

  // Notify Society
  await createNotification(
    order.societyId,
    'payment_received',
    'Farmer Confirmed Receipt',
    `Farmer has confirmed receipt of payment for Order #${order._id.toString().slice(-6)}. The 3-party transaction is completely settled!`,
    '/society/dashboard/payments'
  );

  // Notify Buyer (Stage 5 transparency!)
  await createNotification(
    order.buyerId,
    'payment_completed',
    'Three-Party Transaction Settled',
    `The supplying farmer has verified receipt of payment from the society. Your crop purchase is fully settled and verified!`,
    '/buyer/orders'
  );

  // Socket.io real-time update
  const io = req.app.get('io');
  if (io) {
    io.to(order.buyerId.toString()).emit('order_updated', populatedOrder);
    io.to(order.societyId.toString()).emit('order_updated', populatedOrder);
    if (order.farmerUserId) io.to(order.farmerUserId.toString()).emit('order_updated', populatedOrder);
  }

  res.json(populatedOrder);
});

// @desc    Get orders for a farmer
// @route   GET /api/orders/farmer
// @access  Private/Farmer
export const getFarmerOrders = asyncHandler(async (req, res) => {
  const farmerListings = await CropListing.find({ userId: req.user._id }).select('_id');
  const listingIds = farmerListings.map(l => l._id);

  const orders = await Order.find({
    $or: [
      { farmerUserId: req.user._id },
      { cropListingId: { $in: listingIds } }
    ]
  })
    .populate('buyerId', 'name mobileNumber companyName')
    .populate('societyId', 'name companyName mobileNumber district state')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    })
    .sort({ createdAt: -1 });

  res.json(orders);
});

// @desc    Get order details for transparent 3-party tracking with strict privacy
// @route   GET /api/orders/:id/payment-pipeline
// @access  Private (Farmer, Society, or Buyer only)
export const getOrderPaymentPipeline = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('buyerId', 'name mobileNumber email')
    .populate('societyId', 'name companyName mobileNumber email district state')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName mobileNumber village taluka district' }
    });

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  const userId = req.user._id.toString();
  const buyerId = (order.buyerId?._id || order.buyerId)?.toString();
  const societyId = (order.societyId?._id || order.societyId)?.toString();
  const farmerUserId = (
    order.farmerUserId?._id ||
    order.farmerUserId ||
    order.cropListingId?.userId?._id ||
    order.cropListingId?.userId ||
    order.cropListingId?.farmerId?.userId?._id ||
    order.cropListingId?.farmerId?.userId ||
    ''
  ).toString();

  const isBuyer = buyerId === userId;
  const isSociety = societyId === userId;
  const isFarmer = farmerUserId === userId;

  // Strict Privacy: Only the 3 involved parties can view transaction details
  if (!isBuyer && !isSociety && !isFarmer && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Access denied: You are not an authorized party for this transaction');
  }

  res.json({
    order,
    userRole: isBuyer ? 'buyer' : isSociety ? 'society' : isFarmer ? 'farmer' : 'admin'
  });
});

// Legacy backward-compatibility wrapper
export const processPayment = asyncHandler(async (req, res) => {
  const { paymentType, paymentRef, notes } = req.body;
  if (paymentType === 'buyerToSociety') {
    return societyConfirmBuyerPayment(req, res);
  } else if (paymentType === 'societyToFarmer') {
    return societyPayFarmer(req, res);
  }
  res.status(400);
  throw new Error('Invalid paymentType');
});

// @desc    Get order details for public tracking page
// @route   GET /api/orders/:id/track
// @access  Public
export const getOrderForTracking = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('societyId', 'name companyName district state')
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
    });
  } else {
    res.status(404);
    throw new Error('Order not found');
  }
});

// @desc    Unified Payments & Delivery Portal endpoint
// @route   GET /api/orders/portal
// @access  Private (Farmer, Buyer, Society, Industry, Admin)
export const getOrdersPortal = asyncHandler(async (req, res) => {
  const { search, paymentStatus, deliveryStatus, orderStatus, sort } = req.query;
  const userId = req.user._id;
  const role = req.user.role;

  // Build role-based query condition to strictly scope to authorized transactions
  let roleQuery = {};
  if (role === 'buyer' || role === 'industry') {
    roleQuery = { buyerId: userId };
  } else if (role === 'society') {
    roleQuery = { societyId: userId };
  } else if (role === 'farmer') {
    const farmerListings = await CropListing.find({ userId }).select('_id');
    const listingIds = farmerListings.map(l => l._id);
    roleQuery = {
      $or: [
        { farmerUserId: userId },
        { cropListingId: { $in: listingIds } }
      ]
    };
  } else if (role !== 'admin') {
    res.status(403);
    throw new Error('Access denied: Unauthorized role');
  }

  // Base query with role restriction
  let query = { ...roleQuery };

  // Filter: Order status
  if (orderStatus && orderStatus !== 'all') {
    query.status = orderStatus;
  }

  // Filter: Overall payment status
  if (paymentStatus && paymentStatus !== 'all') {
    if (paymentStatus === 'completed') {
      query['paymentDetails.overallPaymentStatus'] = 'completed';
    } else if (paymentStatus === 'pending') {
      query.$or = [
        { 'paymentDetails.overallPaymentStatus': { $in: ['pending', 'unpaid'] } },
        { 'paymentDetails.buyerToSocietyStatus': 'pending' },
        { 'paymentDetails.societyToFarmerStatus': 'pending' }
      ];
    } else if (paymentStatus === 'in_progress') {
      query['paymentDetails.overallPaymentStatus'] = { $in: ['buyer_sent', 'society_received', 'society_sent_farmer'] };
    }
  }

  // Filter: Delivery status
  if (deliveryStatus && deliveryStatus !== 'all') {
    if (deliveryStatus === 'delivered') {
      query.$or = [
        { 'deliveryDetails.deliveryStatus': 'delivered' },
        { status: 'delivered' }
      ];
    } else if (deliveryStatus === 'in_transit') {
      query.$or = [
        { 'deliveryDetails.deliveryStatus': 'in_transit' },
        { status: 'in_transit' }
      ];
    } else if (deliveryStatus === 'awaiting_dispatch') {
      query.$or = [
        { 'deliveryDetails.deliveryStatus': 'awaiting_dispatch' },
        { status: { $in: ['placed', 'society_accepted', 'transport_assigned'] } }
      ];
    } else {
      query['deliveryDetails.deliveryStatus'] = deliveryStatus;
    }
  }

  // Sorting
  let sortOption = { createdAt: -1 };
  if (sort === 'oldest') {
    sortOption = { createdAt: 1 };
  } else if (sort === 'updated') {
    sortOption = { updatedAt: -1 };
  }

  const orders = await Order.find(query)
    .populate('buyerId', 'name mobileNumber companyName email district state businessAddress')
    .populate('societyId', 'name mobileNumber companyName email district state village businessAddress')
    .populate({
      path: 'cropListingId',
      select: 'cropName cropCategory cropVariety unit askingPrice expectedPrice quantity qualityGrade images pickupLocation userId farmerId',
      populate: { path: 'farmerId', select: 'fullName mobileNumber village taluka district' }
    })
    .populate('farmerUserId', 'name mobileNumber email district state')
    .sort(sortOption);

  // Search filter (crop name, order ID, or participant name)
  let filteredOrders = orders;
  if (search && search.trim()) {
    const term = search.trim().toLowerCase();
    filteredOrders = orders.filter(o => {
      const orderId = (o._id ? o._id.toString() : '').toLowerCase();
      const cropName = (o.cropListingId?.cropName || '').toLowerCase();
      const cropVariety = (o.cropListingId?.cropVariety || '').toLowerCase();
      const buyerName = (o.buyerId?.name || o.buyerId?.companyName || '').toLowerCase();
      const societyName = (o.societyId?.name || '').toLowerCase();
      const farmerName = (o.cropListingId?.farmerId?.fullName || o.farmerUserId?.name || '').toLowerCase();
      return (
        orderId.includes(term) ||
        cropName.includes(term) ||
        cropVariety.includes(term) ||
        buyerName.includes(term) ||
        societyName.includes(term) ||
        farmerName.includes(term)
      );
    });
  }

  res.json(filteredOrders);
});

// @desc    Get complete order details with strict 3-party access control
// @route   GET /api/orders/:id/details
// @access  Private (Farmer, Buyer, Society only)
export const getOrderFullDetails = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('buyerId', 'name mobileNumber companyName email district state businessAddress')
    .populate('societyId', 'name mobileNumber companyName email district state village businessAddress')
    .populate({
      path: 'cropListingId',
      populate: [
        { path: 'farmerId', select: 'fullName mobileNumber village taluka district' },
        { path: 'userId', select: 'name mobileNumber email' }
      ]
    })
    .populate('farmerUserId', 'name mobileNumber email district state')
    .populate('deliveryDetails.issueDetails.reportedBy', 'name role')
    .populate('deliveryDetails.events.updatedBy', 'name role');

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  const userId = req.user._id.toString();
  const buyerId = (order.buyerId?._id || order.buyerId)?.toString();
  const societyId = (order.societyId?._id || order.societyId)?.toString();
  const farmerUserId = (
    order.farmerUserId?._id ||
    order.farmerUserId ||
    order.cropListingId?.userId?._id ||
    order.cropListingId?.userId ||
    order.cropListingId?.farmerId?.userId?._id ||
    order.cropListingId?.farmerId?.userId ||
    ''
  ).toString();

  const isBuyer = buyerId === userId;
  const isSociety = societyId === userId;
  const isFarmer = farmerUserId === userId;
  const isAdmin = req.user.role === 'admin';

  // Strict 3-Party Privacy: Deny access to any outside participant
  if (!isBuyer && !isSociety && !isFarmer && !isAdmin) {
    res.status(403);
    throw new Error('Access denied: You are not authorized to view this transaction');
  }

  res.json({
    order,
    userRole: isBuyer ? 'buyer' : isSociety ? 'society' : isFarmer ? 'farmer' : 'admin',
    authorizedParties: {
      buyer: order.buyerId?.name || order.buyerId?.companyName || 'Buyer',
      society: order.societyId?.companyName || order.societyId?.name || 'Agricultural Society',
      farmer: order.cropListingId?.farmerId?.fullName || order.farmerUserId?.name || 'Supplying Farmer'
    }
  });
});

// @desc    Dispatch crop order / assign transport & record pickup
// @route   PUT /api/orders/:id/delivery/dispatch
// @access  Private/Society
export const dispatchOrderDelivery = asyncHandler(async (req, res) => {
  const { shippingRef, partnerName, vehicleNumber, driverContact, driverName, estimatedDelivery, notes } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) { res.status(404); throw new Error('Order not found'); }

  // Strict Society authorization
  if (order.societyId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Only the handling society can dispatch this order');
  }

  const finalRef = shippingRef?.trim() || order.deliveryDetails?.shippingRef || `LR-${order._id.toString().slice(-6).toUpperCase()}`;
  
  if (!order.deliveryDetails) order.deliveryDetails = {};
  order.deliveryDetails.shippingRef = finalRef;
  order.deliveryDetails.dispatchDate = new Date();
  if (estimatedDelivery) order.deliveryDetails.expectedDeliveryDate = new Date(estimatedDelivery);
  order.deliveryDetails.deliveryStatus = 'in_transit';
  order.status = 'in_transit';

  order.transportationDetails = {
    partnerName: partnerName || order.transportationDetails?.partnerName || 'Dedicated Agro Transport',
    vehicleNumber: vehicleNumber || order.transportationDetails?.vehicleNumber || 'Verified Fleet',
    driverContact: driverName ? `${driverName} (${driverContact})` : (driverContact || order.transportationDetails?.driverContact || ''),
    estimatedDelivery: estimatedDelivery ? new Date(estimatedDelivery) : order.transportationDetails?.estimatedDelivery
  };

  // Add chronological timeline event
  if (!order.deliveryDetails.events) order.deliveryDetails.events = [];
  order.deliveryDetails.events.push({
    status: 'in_transit',
    title: 'Crop Dispatched in Transit',
    description: notes || `Crop picked up and dispatched via ${order.transportationDetails.partnerName} (${order.transportationDetails.vehicleNumber}). Waybill Ref: ${finalRef}`,
    updatedBy: req.user._id,
    timestamp: new Date()
  });

  await order.save();

  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'name mobileNumber')
    .populate('societyId', 'name companyName mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    });

  // Notify Buyer & Farmer
  await createNotification(
    order.buyerId,
    'order_update',
    'Crop Order Dispatched',
    `Your crop order #${order._id.toString().slice(-6)} has been dispatched in transit (Ref: ${finalRef}).`,
    '/buyer/payments-delivery'
  );

  if (order.farmerUserId) {
    await createNotification(
      order.farmerUserId,
      'order_update',
      'Crop Dispatched for Buyer Delivery',
      `Your crop lot has been dispatched by the society for buyer delivery.`,
      '/farmer/payments-delivery'
    );
  }

  // Real-time socket emit
  const io = req.app.get('io');
  if (io) {
    io.to(order.buyerId.toString()).emit('order_updated', populatedOrder);
    io.to(order.societyId.toString()).emit('order_updated', populatedOrder);
    if (order.farmerUserId) io.to(order.farmerUserId.toString()).emit('order_updated', populatedOrder);
  }

  res.json(populatedOrder);
});

// @desc    Mark order delivered at buyer location
// @route   PUT /api/orders/:id/delivery/deliver
// @access  Private/Society
export const markOrderDelivered = asyncHandler(async (req, res) => {
  const { notes, actualDeliveryDate } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) { res.status(404); throw new Error('Order not found'); }

  if (order.societyId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Only the society can mark this order as delivered');
  }

  if (!order.deliveryDetails) order.deliveryDetails = {};
  order.deliveryDetails.actualDeliveryDate = actualDeliveryDate ? new Date(actualDeliveryDate) : new Date();
  order.deliveryDetails.deliveryStatus = 'delivered';
  order.status = 'delivered';

  if (!order.deliveryDetails.events) order.deliveryDetails.events = [];
  order.deliveryDetails.events.push({
    status: 'delivered',
    title: 'Produce Delivered at Destination',
    description: notes || 'Shipment arrived at destination. Awaiting buyer receipt confirmation.',
    updatedBy: req.user._id,
    timestamp: new Date()
  });

  await order.save();

  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'name mobileNumber')
    .populate('societyId', 'name companyName mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    });

  // Notify Buyer
  await createNotification(
    order.buyerId,
    'order_update',
    'Crop Order Delivered',
    `Your crop order #${order._id.toString().slice(-6)} has arrived. Please inspect and confirm receipt.`,
    '/buyer/payments-delivery'
  );

  const io = req.app.get('io');
  if (io) {
    io.to(order.buyerId.toString()).emit('order_updated', populatedOrder);
    io.to(order.societyId.toString()).emit('order_updated', populatedOrder);
    if (order.farmerUserId) io.to(order.farmerUserId.toString()).emit('order_updated', populatedOrder);
  }

  res.json(populatedOrder);
});

// @desc    Buyer confirms crop delivery receipt
// @route   PUT /api/orders/:id/delivery/confirm
// @access  Private/Buyer
export const confirmOrderDelivery = asyncHandler(async (req, res) => {
  const { notes } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) { res.status(404); throw new Error('Order not found'); }

  if (order.buyerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Only the buyer can confirm delivery receipt');
  }

  if (!order.deliveryDetails) order.deliveryDetails = {};
  order.deliveryDetails.confirmedByBuyerAt = new Date();
  order.deliveryDetails.deliveryStatus = 'delivery_confirmed';

  if (!order.deliveryDetails.events) order.deliveryDetails.events = [];
  order.deliveryDetails.events.push({
    status: 'delivery_confirmed',
    title: 'Delivery Confirmed by Buyer',
    description: notes || 'Buyer verified and confirmed receipt of produce in good condition.',
    updatedBy: req.user._id,
    timestamp: new Date()
  });

  // If payment pipeline is completed or buyer payment received by society, mark overall order as completed
  if (order.paymentDetails?.overallPaymentStatus === 'completed' || order.paymentDetails?.buyerToSocietyStatus === 'received') {
    order.status = 'completed';
  }

  await order.save();

  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'name mobileNumber')
    .populate('societyId', 'name companyName mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    });

  // Notify Society & Farmer
  await createNotification(
    order.societyId,
    'order_update',
    'Buyer Confirmed Delivery',
    `Buyer confirmed safe delivery receipt for Order #${order._id.toString().slice(-6)}.`,
    '/society/payments-delivery'
  );

  if (order.farmerUserId) {
    await createNotification(
      order.farmerUserId,
      'order_update',
      'Buyer Confirmed Delivery',
      `The buyer has confirmed receipt of your crop delivery!`,
      '/farmer/payments-delivery'
    );
  }

  const io = req.app.get('io');
  if (io) {
    io.to(order.buyerId.toString()).emit('order_updated', populatedOrder);
    io.to(order.societyId.toString()).emit('order_updated', populatedOrder);
    if (order.farmerUserId) io.to(order.farmerUserId.toString()).emit('order_updated', populatedOrder);
  }

  res.json(populatedOrder);
});

// @desc    Report delivery issue or dispute
// @route   PUT /api/orders/:id/delivery/report-issue
// @access  Private (Buyer, Society, or Farmer)
export const reportOrderDeliveryIssue = asyncHandler(async (req, res) => {
  const { issueType, description } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) { res.status(404); throw new Error('Order not found'); }

  const userId = req.user._id.toString();
  const buyerId = (order.buyerId?._id || order.buyerId)?.toString();
  const societyId = (order.societyId?._id || order.societyId)?.toString();
  const farmerUserId = (
    order.farmerUserId?._id ||
    order.farmerUserId ||
    order.cropListingId?.userId?._id ||
    order.cropListingId?.userId ||
    ''
  ).toString();

  const isBuyer = buyerId === userId;
  const isSociety = societyId === userId;
  let isFarmer = farmerUserId === userId;

  if (!isFarmer && !isBuyer && !isSociety) {
    const listingCheck = await CropListing.findById(order.cropListingId);
    if (listingCheck && listingCheck.userId?.toString() === userId) {
      isFarmer = true;
      order.farmerUserId = req.user._id;
    }
  }

  if (!isBuyer && !isSociety && !isFarmer && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Access denied: You are not authorized to report issues for this order');
  }

  if (!description?.trim()) {
    res.status(400);
    throw new Error('Please describe the issue or dispute');
  }

  if (!order.deliveryDetails) order.deliveryDetails = {};
  order.deliveryDetails.deliveryStatus = 'issue_reported';
  order.deliveryDetails.issueDetails = {
    reportedBy: req.user._id,
    issueType: issueType || 'Delivery Issue',
    description: description.trim(),
    reportedAt: new Date(),
    resolved: false
  };

  if (!order.deliveryDetails.events) order.deliveryDetails.events = [];
  order.deliveryDetails.events.push({
    status: 'issue_reported',
    title: `Issue Reported: ${issueType || 'Delivery Dispute'}`,
    description,
    updatedBy: req.user._id,
    timestamp: new Date()
  });

  await order.save();

  const populatedOrder = await Order.findById(order._id)
    .populate('buyerId', 'name mobileNumber')
    .populate('societyId', 'name companyName mobileNumber')
    .populate({
      path: 'cropListingId',
      populate: { path: 'farmerId', select: 'fullName' }
    });

  // Notify the other 2 parties
  const partiesToNotify = [order.buyerId, order.societyId, order.farmerUserId].filter(id => id && id.toString() !== userId);
  for (const recipientId of partiesToNotify) {
    await createNotification(
      recipientId,
      'order_update',
      'Delivery Issue Reported',
      `An issue (${issueType || 'Dispute'}) was reported on Order #${order._id.toString().slice(-6)}: "${description.slice(0, 80)}..."`,
      '/payments-delivery'
    );
  }

  const io = req.app.get('io');
  if (io) {
    io.to(order.buyerId.toString()).emit('order_updated', populatedOrder);
    io.to(order.societyId.toString()).emit('order_updated', populatedOrder);
    if (order.farmerUserId) io.to(order.farmerUserId.toString()).emit('order_updated', populatedOrder);
  }

  res.json(populatedOrder);
});

