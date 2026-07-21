import express from 'express';
import { getChats, getChatMessages, accessChat } from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateAccessChat, validateMongoId } from '../middleware/validators.js';

const router = express.Router();

router.route('/').get(protect, getChats).post(protect, validateAccessChat, accessChat);
router.route('/:id/messages').get(protect, validateMongoId, getChatMessages);

export default router;
