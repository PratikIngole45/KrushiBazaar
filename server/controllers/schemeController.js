import Scheme from '../models/Scheme.js';
import asyncHandler from 'express-async-handler';

// @desc    Get all active government schemes
// @route   GET /api/schemes
// @access  Public
export const getSchemes = asyncHandler(async (req, res, next) => {
  const query = { isActive: true };
  
  if (req.query.category) {
    query.category = req.query.category;
  }

  const schemes = await Scheme.find(query).sort('-createdAt');
  res.status(200).json(schemes);
});

// @desc    Get scheme by ID
// @route   GET /api/schemes/:id
// @access  Public
export const getSchemeById = asyncHandler(async (req, res, next) => {
  const scheme = await Scheme.findById(req.params.id);
  if (!scheme) {
    res.status(404);
    throw new Error('Scheme not found');
  }
  res.status(200).json(scheme);
});
