import mongoose from 'mongoose';

const DisputeSchema = new mongoose.Schema({
  transaction: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Transaction',
    required: true
  },
  raisedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  against: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reason: {
    type: String,
    required: [true, 'Please provide a reason for the dispute']
  },
  status: {
    type: String,
    enum: ['pending', 'investigating', 'resolved_refunded', 'resolved_released', 'dismissed'],
    default: 'pending'
  },
  adminNotes: {
    type: String
  }
}, { timestamps: true });

export default mongoose.model('Dispute', DisputeSchema);
