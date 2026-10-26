import mongoose from 'mongoose';

const OrderSchema = new mongoose.Schema({
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  societyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  cropListingId: { type: mongoose.Schema.Types.ObjectId, ref: 'CropListing', required: true },
  
  farmerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  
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
      'buyer_payment_sent',   // 6. Buyer marks payment sent to Society
      'buyer_paid_society',   // 7. Society confirms receipt of buyer's payment
      'society_paid_farmer',  // 8. Society records payment sent to Farmer
      'completed',            // 9. Farmer confirms receipt -> Payment & Deal completed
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

  // Crop Delivery & Logistics Tracking
  deliveryDetails: {
    shippingRef: { type: String },
    deliveryStatus: {
      type: String,
      enum: [
        'awaiting_dispatch',
        'ready_for_pickup',
        'picked_up',
        'in_transit',
        'delivered',
        'delivery_confirmed',
        'issue_reported'
      ],
      default: 'awaiting_dispatch'
    },
    dispatchDate: { type: Date },
    expectedDeliveryDate: { type: Date },
    actualDeliveryDate: { type: Date },
    confirmedByBuyerAt: { type: Date },
    issueDetails: {
      reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      issueType: { type: String },
      description: { type: String },
      reportedAt: { type: Date },
      resolved: { type: Boolean, default: false },
      resolvedAt: { type: Date }
    },
    events: [{
      status: { type: String },
      title: { type: String },
      description: { type: String },
      updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      timestamp: { type: Date, default: Date.now }
    }]
  },

  // Transparent Three-Party Payment Tracking Workflow
  paymentDetails: {
    // Payment mode selection (online vs cash)
    buyerPaymentMode: { type: String, enum: ['online', 'cash'], default: 'online' },
    farmerPaymentMode: { type: String, enum: ['online', 'cash'], default: 'online' },
    buyerCashVoucher: { type: String }, // Cash Handover Voucher #
    farmerCashVoucher: { type: String }, // Farmer Cash Disbursal Voucher #
    cashHandoverPin: { type: String }, // 4-digit Cash Verification PIN

    // Stage 1 & 2: Buyer -> Society
    buyerToSocietyStatus: { 
      type: String, 
      enum: ['pending', 'sent', 'received', 'completed', 'failed'], 
      default: 'pending' 
    },
    buyerPaymentRef: { type: String }, // Transaction UTR / Ref Number entered by Buyer
    buyerPaymentNotes: { type: String },
    buyerPaymentSentAt: { type: Date },
    buyerToSocietyConfirmedAt: { type: Date }, // When Society confirms receipt (auto for online, verified for cash)
    societyReceiptNotes: { type: String },

    // Stage 3 & 4: Society -> Farmer
    societyToFarmerStatus: { 
      type: String, 
      enum: ['pending', 'sent', 'received', 'completed', 'failed'], 
      default: 'pending' 
    },
    farmerPaymentRef: { type: String }, // Transaction UTR / Ref Number entered by Society
    farmerPaymentNotes: { type: String },
    societyPaymentSentAt: { type: Date },
    farmerConfirmedAt: { type: Date }, // When Farmer confirms receipt (auto for online, verified for cash)
    farmerReceiptNotes: { type: String },

    // Overall pipeline status
    overallPaymentStatus: {
      type: String,
      enum: ['unpaid', 'pending', 'buyer_sent', 'society_received', 'buyer_paid_society', 'society_sent_farmer', 'completed'],
      default: 'pending'
    },
    paymentCompletedAt: { type: Date }
  }

}, { timestamps: true });

const Order = mongoose.model('Order', OrderSchema);
export default Order;
