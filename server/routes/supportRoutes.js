import express from 'express';
import { createTicket, getAllTickets, resolveTicket } from '../controllers/supportController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .post(protect, createTicket)
  .get(protect, admin, getAllTickets);

router.route('/:id/resolve')
  .put(protect, admin, resolveTicket);

export default router;
