import mongoose from 'mongoose';

const MessageSchema = new mongoose.Schema({
  chatId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat', required: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, minlength: 1, maxlength: 2000 },
  isRead: { type: Boolean, default: false },
  status: { type: String, enum: ['sent', 'delivered', 'seen'], default: 'sent' },
  seenAt: { type: Date },
  expiresAt: { type: Date, required: true }
}, { timestamps: true });

// Index for efficient querying of messages by chat
MessageSchema.index({ chatId: 1, createdAt: 1 });

// TTL Index to automatically delete expired messages in the background
MessageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Message = mongoose.model('Message', MessageSchema);
export default Message;
