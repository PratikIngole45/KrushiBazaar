import express from 'express';
import { 
  createListing, 
  getListings, 
  getFarmerListings, 
  getListingById,
  deleteListing
} from '../controllers/cropListingController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes
router.get('/', getListings);

// Protected routes
router.post('/', protect, authorizeRoles('farmer'), createListing);
router.get('/my/listings', protect, authorizeRoles('farmer'), getFarmerListings);

// Specific routes
router.route('/:id')
  .get(getListingById)
  .delete(protect, authorizeRoles('farmer'), deleteListing);

export default router;
