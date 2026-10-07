import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema({
  name: { type: String },
  companyName: { type: String },
  profileImage: { type: String },
  krushiId: { type: String, unique: true },
  registrationDetails: {
    societyRegNo: String,
    gstNumber: String,
    tradeLicenseNo: String,
    industryType: String,
    societyType: String,
    establishmentYear: String,
    designation: String
  },
  state: { type: String },
  district: { type: String },
  taluka: { type: String },
  village: { type: String },
  businessAddress: { type: String },
  pinCode: { type: String },
  mobileNumber: {
    type: String,
    required: [true, 'Please add a mobile number'],
    match: [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number']
  },
  email: {
    type: String,
    required: [true, 'Please add an email address'],
    unique: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address']
  },
  password: {
    type: String,
    required: [true, 'Please add a password'],
    minlength: 6,
    select: false // Do not return password by default
  },
  role: {
    type: String,
    enum: ['farmer', 'buyer', 'admin', 'society'],
    required: [true, 'Role is required']
  },
  isPhoneVerified: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  otp: { type: String },
  otpExpiry: { type: Date },
  refreshToken: { type: String },
  lastLogin: { type: Date },
  fcmToken: { type: String },
  preferences: {
    pushNotifications: { type: Boolean, default: true },
    emailUpdates: { type: Boolean, default: true }
  }
}, { timestamps: true });

// Encrypt password before saving
UserSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// Method to check password match
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', UserSchema);
export default User;
