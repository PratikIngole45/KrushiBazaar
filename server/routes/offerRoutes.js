import express from 'express';
import { 
  createOffer, 
  getFarmerOffers, 
  getBuyerOffers, 
  respondToOffer,
  getTransactions 
} from '../controllers/offerController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { validateCreateOffer, validateRespondToOffer } from '../middleware/validators.js';

const router = express.Router();

// Get transactions for the logged in user (buyer or farmer)
router.get('/transactions', protect, getTransactions);

// Buyer Routes
router.post('/', protect, authorizeRoles('buyer'), validateCreateOffer, createOffer);
router.get('/buyer', protect, authorizeRoles('buyer'), getBuyerOffers);

// Farmer Routes
router.get('/farmer', protect, authorizeRoles('farmer'), getFarmerOffers);
router.put('/:id/respond', protect, authorizeRoles('farmer'), validateRespondToOffer, respondToOffer);

export default router;
