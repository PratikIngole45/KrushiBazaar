import mongoose from 'mongoose';

const CropAlertSchema = new mongoose.Schema({
  buyerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  cropCategory: { type: String, required: true },
  cropName: { type: String },
  maxPrice: { type: Number },
  state: { type: String },
  district: { type: String },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const CropAlert = mongoose.model('CropAlert', CropAlertSchema);
export default CropAlert;
