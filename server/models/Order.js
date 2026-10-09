import mongoose from 'mongoose';

const OrderSchema = new mongoose.Schema({
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  societyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  cropListingId: { type: mongoose.Schema.Types.ObjectId, ref: 'CropListing', required: true },
  
  quantity: { type: Number, required: true },
  unit: { type: String, required: true },
  totalPrice: { type: Number, required: true },
  
  // Logistics & Delivery Information
  deliveryType: { type: String, enum: ['Delivery', 'Self Pickup'], default: 'Delivery' },
  deliveryAddress: { type: String },
  state: { type: String },
  district: { type: String },
  taluka: { type: String },
  pincode: { type: String },
  preferredDeliveryDate: { type: Date },
  
  // Receiver Details
  receiverName: { type: String },
  receiverMobile: { type: String },
  
  specialInstructions: { type: String },
  paymentMethod: { type: String },
  
  status: {
    type: String,
    enum: [
      'placed',               // 1. Buyer places order to Society
      'society_accepted',     // 2. Society accepts order
      'transport_assigned',   // 3. Society assigns transportation
      'in_transit',           // 4. Order dispatched
      'delivered',            // 5. Order reached buyer
      'buyer_paid_society',   // 6. Buyer completes payment to Society
      'society_paid_farmer',  // 7. Society settles payment with Farmer
      'completed',            // 8. Transaction closed
      'rejected',             // Society rejects order
      'cancelled'             // Buyer cancels order
    ],
    default: 'placed'
  },

  transportationDetails: {
    partnerName: { type: String },
    vehicleNumber: { type: String },
    driverContact: { type: String },
    estimatedDelivery: { type: Date }
  },

  paymentDetails: {
    buyerToSocietyStatus: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    buyerToSocietyDate: { type: Date },
    societyToFarmerStatus: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    societyToFarmerDate: { type: Date }
  }

}, { timestamps: true });

const Order = mongoose.model('Order', OrderSchema);
export default Order;
