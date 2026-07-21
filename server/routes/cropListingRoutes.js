import express from 'express';
import { 
  createListing, 
  getListings, 
  getFarmerListings, 
  getListingById,
  deleteListing
} from '../controllers/cropListingController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { validateCreateListing, validateMongoId } from '../middleware/validators.js';

const router = express.Router();

// Public routes
router.get('/', getListings);

// Protected routes
router.post('/', protect, authorizeRoles('farmer'), validateCreateListing, createListing);
router.get('/my/listings', protect, authorizeRoles('farmer'), getFarmerListings);

// Specific routes
router.route('/:id')
  .get(validateMongoId, getListingById)
  .delete(protect, authorizeRoles('farmer'), validateMongoId, deleteListing);

export default router;
