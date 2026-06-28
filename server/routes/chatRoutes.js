import express from 'express';
import { getChats, getChatMessages, accessChat } from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/').get(protect, getChats).post(protect, accessChat);
router.route('/:id/messages').get(protect, getChatMessages);

export default router;
