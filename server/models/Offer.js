import mongoose from 'mongoose';

const OfferSchema = new mongoose.Schema({
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'CropListing', required: true },
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'BuyerProfile', required: true },
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'FarmerProfile', required: true },
  
  // Offer details
  offeredPrice: { type: Number, required: true },   // per unit
  quantity: { type: Number, required: true },
  message: { type: String },
  
  // Status
  status: { 
    type: String, 
    enum: ['pending', 'accepted', 'rejected', 'withdrawn'], 
    default: 'pending' 
  }
}, { timestamps: true });

// Index for efficient querying by buyer or farmer
OfferSchema.index({ buyerId: 1, createdAt: -1 });
OfferSchema.index({ farmerId: 1, status: 1 });
OfferSchema.index({ listingId: 1 });

const Offer = mongoose.model('Offer', OfferSchema);
export default Offer;
