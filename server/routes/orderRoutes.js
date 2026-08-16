import express from 'express';
import { placeOrder, getSocietyOrders, getBuyerOrders, updateOrderStatus, processPayment } from '../controllers/orderController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, authorizeRoles('buyer', 'industry'), placeOrder);
router.get('/society', protect, authorizeRoles('society'), getSocietyOrders);
router.get('/buyer', protect, authorizeRoles('buyer'), getBuyerOrders);
router.put('/:id/status', protect, authorizeRoles('society'), updateOrderStatus);
router.put('/:id/payment', protect, authorizeRoles('society'), processPayment);

export default router;
