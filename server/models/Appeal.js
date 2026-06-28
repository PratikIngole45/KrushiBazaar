import mongoose from 'mongoose';

const AppealSchema = new mongoose.Schema({
  mobileNumber: {
    type: String,
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'resolved'],
    default: 'pending'
  }
}, { timestamps: true });

const Appeal = mongoose.model('Appeal', AppealSchema);
export default Appeal;
