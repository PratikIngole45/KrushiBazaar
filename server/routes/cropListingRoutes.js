import express from 'express';
import {
  createListing,
  getListings,
  getFarmerListings,
  getListingById,
  updateListing,
  deleteListing,
  getProcurementQueue,
  sendProcurementRequest,
  markDelivered,
  inspectCrop,
  gradeAndPriceCrop,
  sendFinalOffer,
  farmerRespondToOffer,
  packageCrop,
  generateQRAndStore,
  packageAndStoreCrop,
  getWarehouseInventory,
  publishToMarketplace
} from '../controllers/cropListingController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { validateCreateListing, validateMongoId } from '../middleware/validators.js';

const router = express.Router();

// Public routes
router.get('/', getListings);

// Protected routes
router.post('/', protect, authorizeRoles('farmer'), validateCreateListing, createListing);
router.get('/my/listings', protect, authorizeRoles('farmer'), getFarmerListings);

router.get('/warehouse/inventory', protect, authorizeRoles('society'), getWarehouseInventory);
router.get('/procurement/queue', protect, authorizeRoles('society'), getProcurementQueue);
router.put('/:id/society-request', protect, authorizeRoles('society'), validateMongoId, sendProcurementRequest);
router.put('/:id/mark-delivered', protect, authorizeRoles('farmer'), validateMongoId, markDelivered);
router.put('/:id/inspect', protect, authorizeRoles('society'), validateMongoId, inspectCrop);
router.put('/:id/grade', protect, authorizeRoles('society'), validateMongoId, gradeAndPriceCrop);
router.put('/:id/send-offer', protect, authorizeRoles('society'), validateMongoId, sendFinalOffer);
router.put('/:id/respond-offer', protect, authorizeRoles('farmer'), validateMongoId, farmerRespondToOffer);
router.put('/:id/package', protect, authorizeRoles('society'), validateMongoId, packageCrop);
router.put('/:id/store', protect, authorizeRoles('society'), validateMongoId, generateQRAndStore);
router.put('/:id/package-and-store', protect, authorizeRoles('society'), validateMongoId, packageAndStoreCrop);
router.put('/:id/publish', protect, authorizeRoles('society'), validateMongoId, publishToMarketplace);

// Specific routes
router.route('/:id')
  .get(validateMongoId, getListingById)
  .put(protect, authorizeRoles('farmer'), validateMongoId, updateListing)
  .delete(protect, authorizeRoles('farmer'), validateMongoId, deleteListing);

export default router;
