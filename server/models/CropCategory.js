import mongoose from 'mongoose';

const CropCategorySchema = new mongoose.Schema({
  categoryName: { type: String, required: true }, // "Oilseeds", "Cereals", "Pulses", "Vegetables", "Fruits", "Spices", "Cash Crops", "Fiber Crops"
  categoryNameHi: String,
  categoryNameMr: String,
  crops: [{
    name: String,
    nameHi: String,
    nameMr: String,
    varieties: [String],
    icon: String,
    defaultUnit: String
  }],
  isActive: { type: Boolean, default: true }
});

const CropCategory = mongoose.model('CropCategory', CropCategorySchema);
export default CropCategory;
