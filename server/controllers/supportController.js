import asyncHandler from 'express-async-handler';
import SupportTicket from '../models/SupportTicket.js';

// @desc    Create a new support ticket
// @route   POST /api/support
// @access  Private
const createTicket = asyncHandler(async (req, res) => {
  const { subject, message } = req.body;

  if (!subject || !message) {
    res.status(400);
    throw new Error('Please provide subject and message');
  }

  const ticket = await SupportTicket.create({
    user: req.user._id,
    subject,
    message
  });

  res.status(201).json(ticket);
});

// @desc    Get all support tickets (admin only)
// @route   GET /api/support
// @access  Private/Admin
const getAllTickets = asyncHandler(async (req, res) => {
  const tickets = await SupportTicket.find({}).populate('user', 'name krushiId mobileNumber email role').sort({ createdAt: -1 });
  res.json(tickets);
});

// @desc    Mark a ticket as resolved (admin only)
// @route   PUT /api/support/:id/resolve
// @access  Private/Admin
const resolveTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findById(req.params.id);

  if (ticket) {
    ticket.status = 'Resolved';
    const updatedTicket = await ticket.save();
    res.json(updatedTicket);
  } else {
    res.status(404);
    throw new Error('Ticket not found');
  }
});

export { createTicket, getAllTickets, resolveTicket };
