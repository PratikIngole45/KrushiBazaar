import mongoose from 'mongoose';

const ChatSchema = new mongoose.Schema({
  participants: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['farmer', 'buyer', 'society', 'industry', 'admin'], required: true }
  }],
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'CropListing' }, // Optional, linking chat to a specific listing
  lastMessage: {
    text: String,
    senderId: mongoose.Schema.Types.ObjectId,
    timestamp: Date
  },
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active'
  }
}, { timestamps: true });

// Index for efficient querying by participants
ChatSchema.index({ 'participants.userId': 1 });

const Chat = mongoose.model('Chat', ChatSchema);
export default Chat;
