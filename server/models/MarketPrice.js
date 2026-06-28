import mongoose from 'mongoose';

const MarketPriceSchema = new mongoose.Schema({
  cropName: { type: String, required: true },
  cropCategory: { type: String },
  variety: { type: String },
  
  // Price data (in ₹ per Quintal)
  minPrice: { type: Number, required: true },
  maxPrice: { type: Number, required: true },
  avgPrice: { type: Number, required: true },
  modalPrice: { type: Number }, // most common trading price
  
  // Market details
  marketName: { type: String, required: true }, // "Akot APMC"
  marketCode: { type: String },
  state: { type: String, required: true },
  district: { type: String, required: true },
  taluka: { type: String },
  
  // Date
  priceDate: { type: Date, required: true },
  
  // Trend (compared to previous day)
  priceChange: { type: Number }, // ₹ change
  priceChangePercent: { type: Number }, // % change
  trend: { type: String, enum: ['up', 'down', 'stable'] },
  
  source: { type: String, default: 'agmarknet' }, // data source
  
}, { timestamps: true });

MarketPriceSchema.index({ cropName: 1, marketName: 1, priceDate: -1 });
MarketPriceSchema.index({ state: 1, district: 1 });
MarketPriceSchema.index({ cropName: 'text', marketName: 'text' });

const MarketPrice = mongoose.model('MarketPrice', MarketPriceSchema);
export default MarketPrice;
