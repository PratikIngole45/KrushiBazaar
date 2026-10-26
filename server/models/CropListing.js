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
  askingPrice: { type: Number }, // Single required farmer asking/expected price
  expectedPrice: { type: Number }, // Maintained for backward-compatibility
  minimumPrice: { type: Number }, // Maintained for backward-compatibility

  // Quality
  qualityGrade: { type: String, enum: ['A', 'B', 'C', 'Premium', 'Rejected', 'Grade A', 'Grade B', 'Grade C'] },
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

  // Society & Warehouse Info
  societyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  qrCode: { type: String },
  warehouseLocation: {
    address: { type: String },
    rack: { type: String },
    shelf: { type: String }
  },

  // Society Inspection Details
  inspectionDetails: {
    appointmentDate: { type: String },
    appointmentTime: { type: String },
    inspectionId: { type: String },
    procurementId: { type: String },
    inspectorName: { type: String },
    inspectionDate: { type: String },
    inspectionLocation: { type: String },
    receivedQty: { type: String },
    acceptedQty: { type: String },
    rejectedQty: { type: String },
    size: { type: String },
    color: { type: String },
    freshness: { type: String },
    damage: { type: String },
    impurities: { type: String },
    moisture: { type: String },
    physicalDamage: { type: String },
    pestDamage: { type: String },
    condition: { type: String },
    cropSpecificParams: { type: Object },
    remarks: { type: String },
    inspectedAt: { type: Date }
  },

  // Society Packaging Details
  packagingDetails: {
    packageId: { type: String },
    batchNumber: { type: String },
    weight: { type: Number },
    unit: { type: String },
    packagedAt: { type: Date }
  },

  // Supply Chain Status Pipeline
  status: {
    type: String,
    enum: [
      'listed',                  // 1. Farmer lists crop
      'society_requested',       // 2. Society sends procurement request
      'farmer_delivered',        // 3. Farmer brings crop to society
      'inspected',               // 4. Inspection Officer completes check
      'graded',                  // 5. Grading completed
      'price_offered',           // 6. Smart Price + Final Offer made
      'farmer_rejected_price',   // 7a. Farmer rejects, crop returned
      'farmer_accepted_price',   // 7b. Farmer accepts final offer
      'packaged',                // 8. Packaged by Society
      'in_warehouse',            // 9. QR Generated and Stored
      'published',               // 10. Live on marketplace
      'sold', 'expired', 'archived', 'paused', 'rejected' // End states
    ],
    default: 'listed'
  },

  // Metrics
  viewCount: { type: Number, default: 0 },
  offerCount: { type: Number, default: 0 },

  // Offer Details & Justification
  priceBreakdown: {
    baseRate: { type: Number },
    gradePremium: { type: String }, // e.g., "+5% (Grade A)"
    demandAdjustment: { type: String }, // e.g., "+2% (High Demand)"
    qualityDeduction: { type: String }, // e.g., "-₹150 (High impurities)"
    finalSuggestedPrice: { type: Number },
    justificationText: { type: String }
  },

  // Deal Info
  soldTo: { type: mongoose.Schema.Types.ObjectId, ref: 'BuyerProfile' },
  soldPrice: { type: Number },
  soldDate: { type: Date },

  // Auto-expire
  expiryDate: { type: Date },

}, { timestamps: true });

CropListingSchema.index({ 'pickupLocation.coordinates': '2dsphere' });
CropListingSchema.index({ cropName: 'text', description: 'text', cropCategory: 'text' });
CropListingSchema.pre('validate', function(next) {
  const price = this.askingPrice || this.expectedPrice || this.minimumPrice;
  if (price !== undefined && price !== null) {
    if (!this.askingPrice) this.askingPrice = price;
    if (!this.expectedPrice) this.expectedPrice = price;
    if (!this.minimumPrice) this.minimumPrice = price;
  }
  if (typeof next === 'function') next();
});

const CropListing = mongoose.model('CropListing', CropListingSchema);
export default CropListing;
