import mongoose from 'mongoose';

const ReviewSchema = new mongoose.Schema({
  reviewerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  revieweeId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  listingId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'CropListing' 
  },
  rating: { 
    type: Number, 
    required: true, 
    min: 1, 
    max: 5 
  },
  comment: { 
    type: String, 
    maxLength: 1000 
  },
  reviewerRole: {
    type: String,
    enum: ['farmer', 'buyer', 'society'],
    required: true
  }
}, { timestamps: true });

// Prevent duplicate reviews for the same listing/transaction
ReviewSchema.index({ reviewerId: 1, revieweeId: 1, listingId: 1 }, { unique: true });

const Review = mongoose.model('Review', ReviewSchema);
export default Review;
