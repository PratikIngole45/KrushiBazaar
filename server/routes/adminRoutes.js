import express from 'express';
import { getSystemStats, getUsers, toggleUserStatus, getListings, updateListingStatus, createAnnouncement, getAdminAnnouncements, updateAnnouncement, deleteAnnouncement, getDisputes, resolveDispute, getAdminSchemes, createScheme, updateScheme, deleteScheme } from '../controllers/adminController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { validateMongoId } from '../middleware/validators.js';

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(authorizeRoles('admin'));

router.get('/stats', getSystemStats);
router.get('/users', getUsers);
router.put('/users/:id/status', validateMongoId, toggleUserStatus);

router.get('/listings', getListings);
router.put('/listings/:id/status', validateMongoId, updateListingStatus);

router.post('/announcements', createAnnouncement);
router.get('/announcements', getAdminAnnouncements);
router.put('/announcements/:id', validateMongoId, updateAnnouncement);
router.delete('/announcements/:id', validateMongoId, deleteAnnouncement);

router.get('/disputes', getDisputes);
router.put('/disputes/:id/resolve', resolveDispute);

router.route('/schemes')
  .get(getAdminSchemes)
  .post(createScheme);
router.route('/schemes/:id')
  .put(updateScheme)
  .delete(deleteScheme);

export default router;
