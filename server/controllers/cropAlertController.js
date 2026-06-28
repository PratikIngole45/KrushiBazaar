import asyncHandler from 'express-async-handler';
import CropAlert from '../models/CropAlert.js';

// @desc    Create a new crop alert
// @route   POST /api/crop-alerts
// @access  Private (Buyer)
export const createCropAlert = asyncHandler(async (req, res) => {
  const { cropCategory, cropName, maxPrice, state, district } = req.body;

  const alert = await CropAlert.create({
    buyerId: req.user._id,
    cropCategory,
    cropName,
    maxPrice,
    state,
    district
  });

  res.status(201).json(alert);
});

// @desc    Get user's crop alerts
// @route   GET /api/crop-alerts
// @access  Private (Buyer)
export const getCropAlerts = asyncHandler(async (req, res) => {
  const alerts = await CropAlert.find({ buyerId: req.user._id }).sort('-createdAt');
  res.status(200).json(alerts);
});

// @desc    Delete a crop alert
// @route   DELETE /api/crop-alerts/:id
// @access  Private (Buyer)
export const deleteCropAlert = asyncHandler(async (req, res) => {
  const alert = await CropAlert.findById(req.params.id);

  if (!alert) {
    res.status(404);
    throw new Error('Alert not found');
  }

  if (alert.buyerId.toString() !== req.user._id.toString()) {
    res.status(401);
    throw new Error('Not authorized to delete this alert');
  }

  await alert.deleteOne();
  res.status(200).json({ message: 'Alert removed' });
});
