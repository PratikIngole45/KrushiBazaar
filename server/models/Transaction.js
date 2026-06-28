import mongoose from 'mongoose';

const TransactionSchema = new mongoose.Schema({
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'CropListing', required: true },
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'BuyerProfile', required: true },
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'FarmerProfile', required: true },
  offerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer', required: true },
  
  finalPrice: { type: Number, required: true },
  quantity: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  
  status: { type: String, enum: ['completed', 'cancelled'], default: 'completed' },
  dealDate: { type: Date, default: Date.now }
}, { timestamps: true });

TransactionSchema.index({ buyerId: 1, dealDate: -1 });
TransactionSchema.index({ farmerId: 1, dealDate: -1 });

const Transaction = mongoose.model('Transaction', TransactionSchema);
export default Transaction;
