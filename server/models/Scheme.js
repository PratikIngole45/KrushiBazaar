import mongoose from 'mongoose';

const SchemeSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['Central Government', 'State Government', 'Subsidy', 'Loan', 'Training'],
    required: true
  },
  eligibility: { type: String, required: true },
  benefits: { type: String, required: true },
  applicationLink: { type: String, required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const Scheme = mongoose.model('Scheme', SchemeSchema);
export default Scheme;
