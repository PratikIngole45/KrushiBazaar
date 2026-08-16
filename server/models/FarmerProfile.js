import mongoose from 'mongoose';

const FarmerProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  fullName: { type: String, required: true },
  email: { type: String },
  profileImage: { type: String },
  address: {
    fullAddress: String,
    state: { type: String, required: true },
    district: { type: String, required: true },
    taluka: { type: String, required: true },
    village: { type: String, required: true },
    pincode: String
  },
  farmLocation: {
    type: { type: String, enum: ['Point'] },
    coordinates: { type: [Number] } // [longitude, latitude]
  },
  farmSize: {
    value: Number,
    unit: { type: String, enum: ['Acre', 'Hectare', 'Guntha'] }
  },
  mainCrops: [String],
  marketWatchlist: [{ type: String }],
  aadhaarNumber: { type: String },
  aadhaarVerified: { type: Boolean, default: false },
  bankDetails: {
    accountNumber: String,
    ifscCode: String,
    bankName: String,
    accountHolderName: String,
    upiId: String
  },
  isVerified: { type: Boolean, default: false },
  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  },
  totalListings: { type: Number, default: 0 },
  totalSales: { type: Number, default: 0 },
  totalRevenue: { type: Number, default: 0 },
  preferredLanguage: { type: String, enum: ['en', 'hi', 'mr'], default: 'mr' }
}, { timestamps: true });

// Create 2dsphere index for geospatial queries
FarmerProfileSchema.index({ farmLocation: '2dsphere' });

const FarmerProfile = mongoose.model('FarmerProfile', FarmerProfileSchema);
export default FarmerProfile;
