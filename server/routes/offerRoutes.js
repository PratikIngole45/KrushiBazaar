import express from 'express';
import { 
  createOffer, 
  getFarmerOffers, 
  getBuyerOffers, 
  respondToOffer,
  getTransactions 
} from '../controllers/offerController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get transactions for the logged in user (buyer or farmer)
router.get('/transactions', protect, getTransactions);

// Buyer Routes
router.post('/', protect, authorizeRoles('buyer'), createOffer);
router.get('/buyer', protect, authorizeRoles('buyer'), getBuyerOffers);

// Farmer Routes
router.get('/farmer', protect, authorizeRoles('farmer'), getFarmerOffers);
router.put('/:id/respond', protect, authorizeRoles('farmer'), respondToOffer);

export default router;

