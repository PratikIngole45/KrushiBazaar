import express from 'express';
import { toggleSavedListing, getSavedListings } from '../controllers/savedListingController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(authorizeRoles('buyer'));

router.get('/', getSavedListings);
router.post('/:id/toggle', toggleSavedListing);

export default router;
