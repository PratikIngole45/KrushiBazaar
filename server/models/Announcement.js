import mongoose from 'mongoose';

const AnnouncementSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide an announcement title']
  },
  message: {
    type: String,
    required: [true, 'Please provide an announcement message']
  },
  targetRole: {
    type: String,
    enum: ['all', 'farmer', 'buyer', 'society', 'industry'],
    default: 'all'
  },
  type: {
    type: String,
    enum: ['info', 'warning', 'success', 'error'],
    default: 'info'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  expiresAt: {
    type: Date,
    expires: 0
  }
}, { timestamps: true });

export default mongoose.model('Announcement', AnnouncementSchema);
