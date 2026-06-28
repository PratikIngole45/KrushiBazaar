import mongoose from 'mongoose';

const CropListingSchema = new mongoose.Schema({
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'FarmerProfile', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  // Crop Details
  cropName: { type: String, required: true },
  cropCategory: { type: String, required: true },
  cropVariety: { type: String },
  description: { type: String },
  
  // Quantity & Pricing
  quantity: { type: Number, required: true },
  unit: { type: String, enum: ['Kg', 'Quintal', 'Ton', 'Dozen', 'Piece'], required: true },
  expectedPrice: { type: Number, required: true }, // per unit
  minimumPrice: { type: Number, required: true }, // per unit — lowest the farmer will accept
  
  // Quality
  qualityGrade: { type: String, enum: ['A', 'B', 'C', 'Premium'] },
  isOrganic: { type: Boolean, default: false },
  moisturePercentage: { type: Number },
  harvestDate: { type: Date },
  shelfLife: { type: String }, // "7 days", "30 days"
  
  // Location (pickup point)
  pickupLocation: {
    fullAddress: { type: String, required: true },
    state: { type: String, required: true },
    district: { type: String, required: true },
    taluka: { type: String, required: true },
    village: { type: String },
    pincode: String,
    coordinates: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] } // [longitude, latitude]
    }
  },
  
  // Media
  images: [{ type: String }], // Cloudinary URLs
  videos: [{ type: String }],
  
  // Contact
  contactNumber: { type: String, required: true },
  whatsappNumber: { type: String },
  
  // Status
  status: { 
    type: String, 
    enum: ['active', 'sold', 'expired', 'archived', 'paused'], 
    default: 'active' 
  },
  
  // Metrics
  viewCount: { type: Number, default: 0 },
  offerCount: { type: Number, default: 0 },
  
  // Deal Info
  soldTo: { type: mongoose.Schema.Types.ObjectId, ref: 'BuyerProfile' },
  soldPrice: { type: Number },
  soldDate: { type: Date },
  
  // Auto-expire
  expiryDate: { type: Date }, 
  
}, { timestamps: true });

CropListingSchema.index({ 'pickupLocation.coordinates': '2dsphere' });
CropListingSchema.index({ cropName: 'text', description: 'text', cropCategory: 'text' });
CropListingSchema.index({ status: 1, cropCategory: 1, 'pickupLocation.state': 1 });

const CropListing = mongoose.model('CropListing', CropListingSchema);
export default CropListing;
