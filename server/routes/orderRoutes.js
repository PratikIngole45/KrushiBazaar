import express from 'express';
import { 
  placeOrder, 
  getSocietyOrders, 
  getBuyerOrders, 
  getFarmerOrders,
  getOrdersPortal,
  getOrderFullDetails,
  updateOrderStatus, 
  processPayment, 
  buyerSendPayment,
  societyConfirmBuyerPayment,
  societyPayFarmer,
  farmerConfirmPaymentReceipt,
  dispatchOrderDelivery,
  markOrderDelivered,
  confirmOrderDelivery,
  reportOrderDeliveryIssue,
  getOrderPaymentPipeline,
  getOrderForTracking 
} from '../controllers/orderController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

// Order creation & role-based listing
router.post('/', protect, authorizeRoles('buyer', 'industry'), placeOrder);
router.get('/portal', protect, getOrdersPortal);
router.get('/society', protect, authorizeRoles('society'), getSocietyOrders);
router.get('/buyer', protect, authorizeRoles('buyer'), getBuyerOrders);
router.get('/farmer', protect, authorizeRoles('farmer'), getFarmerOrders);

// Transportation & general order status
router.put('/:id/status', protect, authorizeRoles('society'), updateOrderStatus);

// Order Detailed View & Delivery Workflow
router.get('/:id/details', protect, getOrderFullDetails);
router.put('/:id/delivery/dispatch', protect, authorizeRoles('society', 'admin'), dispatchOrderDelivery);
router.put('/:id/delivery/deliver', protect, authorizeRoles('society', 'admin'), markOrderDelivered);
router.put('/:id/delivery/confirm', protect, authorizeRoles('buyer', 'industry', 'admin'), confirmOrderDelivery);
router.put('/:id/delivery/report-issue', protect, reportOrderDeliveryIssue);

// Transparent Three-Party Payment Tracking Workflow
router.put('/:id/payment/buyer-send', protect, authorizeRoles('buyer', 'industry'), buyerSendPayment);
router.put('/:id/payment/society-confirm-receipt', protect, authorizeRoles('society'), societyConfirmBuyerPayment);
router.put('/:id/payment/society-pay-farmer', protect, authorizeRoles('society'), societyPayFarmer);
router.put('/:id/payment/farmer-confirm-receipt', protect, authorizeRoles('farmer'), farmerConfirmPaymentReceipt);
router.get('/:id/payment-pipeline', protect, getOrderPaymentPipeline);

// Legacy payment route
router.put('/:id/payment', protect, authorizeRoles('society'), processPayment);

// Public tracking
router.get('/:id/track', getOrderForTracking);

export default router;

