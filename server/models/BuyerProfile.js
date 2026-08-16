import mongoose from 'mongoose';

const BuyerProfileSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    unique: true 
  },
  fullName: { type: String, required: true },
  companyName: { type: String },
  buyerType: { 
    type: String, 
    enum: ['Agent', 'Trader', 'Wholesaler', 'Retailer', 'Individual', 'Industry'], 
    required: true 
  },
  email: { type: String },
  profileImage: { type: String },
  address: {
    fullAddress: String,
    state: { type: String, required: true },
    district: { type: String, required: true },
    taluka: String,
    pincode: String
  },
  gstNumber: { type: String },
  businessLicense: { type: String },
  isVerified: { type: Boolean, default: false },
  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  },
  savedFarmers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'FarmerProfile' }],
  savedListings: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CropListing' }],
  cropAlerts: [{
    cropName: String,
    cropCategory: String,
    maxDistance: Number, // km
    maxPrice: Number,
    state: String,
    district: String,
    isActive: { type: Boolean, default: true }
  }],
  totalPurchases: { type: Number, default: 0 },
  totalSpending: { type: Number, default: 0 },
  preferredLanguage: { type: String, enum: ['en', 'hi', 'mr'], default: 'en' }
}, { timestamps: true });

const BuyerProfile = mongoose.model('BuyerProfile', BuyerProfileSchema);
export default BuyerProfile;
