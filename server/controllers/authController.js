import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import FarmerProfile from '../models/FarmerProfile.js';
import BuyerProfile from '../models/BuyerProfile.js';
import generateToken from '../utils/generateToken.js';
import OTP from '../models/OTP.js';
import { sendOTP as dispatchSMS } from '../services/sms/index.js';

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = asyncHandler(async (req, res) => {
  const { mobileNumber, password, role, name, state, district, taluka, village, companyName, buyerType } = req.body;

  const userExists = await User.findOne({ mobileNumber });

  if (userExists) {
    // Self-healing: Check if the user has a profile. If not, it was a failed registration, so we delete it.
    let profileExists = null;
    if (userExists.role === 'farmer') {
      profileExists = await FarmerProfile.findOne({ userId: userExists._id });
    } else if (userExists.role === 'buyer') {
      profileExists = await BuyerProfile.findOne({ userId: userExists._id });
    }

    if (!profileExists) {
      await User.findByIdAndDelete(userExists._id);
    } else {
      res.status(400);
      throw new Error('User already exists with this mobile number');
    }
  }

  // Create base user
  const user = await User.create({
    mobileNumber,
    password,
    role,
    // In a real app with OTP, this would be false until verified
    isPhoneVerified: true 
  });

  if (user) {
    let profile;
    try {
      // Create Role-Specific Profile
      if (role === 'farmer') {
        profile = await FarmerProfile.create({
          userId: user._id,
          fullName: name,
          address: { state, district, taluka, village }
        });
      } else if (role === 'buyer') {
        profile = await BuyerProfile.create({
          userId: user._id,
          fullName: name,
          companyName,
          buyerType: buyerType || 'Trader',
          address: { state, district, taluka }
        });
      }
    } catch (profileError) {
      // Rollback user creation if profile fails
      await User.findByIdAndDelete(user._id);
      res.status(400);
      throw new Error(profileError.message);
    }

    res.status(201).json({
      _id: user._id,
      mobileNumber: user.mobileNumber,
      role: user.role,
      name: name,
      profileId: profile ? profile._id : null,
      token: generateToken(user._id),
      message: 'User registered successfully'
    });
  } else {
    res.status(400);
    throw new Error('Invalid user data');
  }
});

// @desc    Auth user & get token (Login)
// @route   POST /api/auth/login
// @access  Public
const loginUser = asyncHandler(async (req, res) => {
  const { mobileNumber, password } = req.body;

  // Find user and explicitly select password field (since it is select: false in model)
  const user = await User.findOne({ mobileNumber }).select('+password');

  if (user && (await user.matchPassword(password))) {
    if (!user.isActive) {
      res.status(403);
      throw new Error('Your account has been suspended by an administrator.');
    }
    
    // Fetch profile data based on role
    let profileData = null;
    let name = 'User';
    if (user.role === 'farmer') {
      profileData = await FarmerProfile.findOne({ userId: user._id });
      name = profileData?.fullName;
    } else if (user.role === 'buyer') {
      profileData = await BuyerProfile.findOne({ userId: user._id });
      name = profileData?.fullName;
    } else if (user.role === 'admin') {
      name = 'Admin';
    }

    res.json({
      _id: user._id,
      mobileNumber: user.mobileNumber,
      role: user.role,
      name: name,
      profileId: profileData ? profileData._id : null,
      token: generateToken(user._id),
    });
  } else {
    res.status(401);
    throw new Error('Invalid mobile number or password');
  }
});

// ─── OTP Helpers ──────────────────────────────────────────────

const OTP_COOLDOWN_SECONDS = 60; // Minimum gap between OTP sends for same number
const OTP_MAX_ATTEMPTS = 5;      // Max OTPs per number within the cooldown window

/**
 * Shared logic for generating + dispatching an OTP.
 * Used by both sendOtp and resendOtp.
 */
const generateAndSendOTP = async (mobileNumber) => {
  // Rate-limit: check if an OTP was sent recently
  const recentOtp = await OTP.findOne({ mobileNumber }).sort({ createdAt: -1 });

  if (recentOtp) {
    const elapsedSeconds = (Date.now() - new Date(recentOtp.createdAt).getTime()) / 1000;
    if (elapsedSeconds < OTP_COOLDOWN_SECONDS) {
      const waitTime = Math.ceil(OTP_COOLDOWN_SECONDS - elapsedSeconds);
      return { success: false, cooldown: true, waitTime };
    }
  }

  // Generate a 6-digit OTP
  const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

  // Save to DB (clear old OTPs for this number first)
  await OTP.deleteMany({ mobileNumber });
  await OTP.create({
    mobileNumber,
    otp: otpCode,
  });

  // Dispatch via the active SMS provider
  const smsSuccess = await dispatchSMS(mobileNumber, otpCode);

  return { success: smsSuccess, otpCode };
};

// @desc    Send OTP for phone verification
// @route   POST /api/auth/send-otp
// @access  Public
const sendOtp = asyncHandler(async (req, res) => {
  const { mobileNumber } = req.body;

  if (!mobileNumber || !/^[6-9]\d{9}$/.test(mobileNumber)) {
    res.status(400);
    throw new Error('Valid 10-digit mobile number is required');
  }

  const result = await generateAndSendOTP(mobileNumber);

  if (result.cooldown) {
    res.status(429);
    throw new Error(`Please wait ${result.waitTime} seconds before requesting another OTP`);
  }

  if (result.success) {
    res.status(200).json({ message: 'OTP sent successfully' });
  } else {
    res.status(500);
    throw new Error('Failed to send OTP via SMS gateway');
  }
});

// @desc    Resend OTP (same logic, separate route for clarity)
// @route   POST /api/auth/resend-otp
// @access  Public
const resendOtp = asyncHandler(async (req, res) => {
  const { mobileNumber } = req.body;

  if (!mobileNumber || !/^[6-9]\d{9}$/.test(mobileNumber)) {
    res.status(400);
    throw new Error('Valid 10-digit mobile number is required');
  }

  const result = await generateAndSendOTP(mobileNumber);

  if (result.cooldown) {
    return res.status(429).json({
      message: `Please wait ${result.waitTime} seconds before resending`,
      waitTime: result.waitTime,
    });
  }

  if (result.success) {
    res.status(200).json({ message: 'OTP resent successfully' });
  } else {
    res.status(500);
    throw new Error('Failed to resend OTP');
  }
});

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyOtp = asyncHandler(async (req, res) => {
  const { mobileNumber, otp } = req.body;

  if (!mobileNumber || !otp) {
    res.status(400);
    throw new Error('Mobile number and OTP are required');
  }

  const record = await OTP.findOne({ mobileNumber, otp });

  if (record) {
    // Delete OTP after successful verification
    await OTP.deleteOne({ _id: record._id });
    res.status(200).json({ message: 'OTP verified successfully' });
  } else {
    res.status(400);
    throw new Error('Invalid or expired OTP');
  }
});

// @desc    Verify Reset Password OTP (does not delete it)
// @route   POST /api/auth/verify-reset-otp
// @access  Public
const verifyResetOtp = asyncHandler(async (req, res) => {
  const { mobileNumber, otp } = req.body;

  if (!mobileNumber || !otp) {
    res.status(400);
    throw new Error('Mobile number and OTP are required');
  }

  const record = await OTP.findOne({ mobileNumber, otp });

  if (record) {
    res.status(200).json({ message: 'OTP is valid' });
  } else {
    res.status(400);
    throw new Error('Invalid or expired OTP');
  }
});

// @desc    Forgot Password - Send OTP
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = asyncHandler(async (req, res) => {
  const { mobileNumber } = req.body;

  if (!mobileNumber || !/^[6-9]\d{9}$/.test(mobileNumber)) {
    res.status(400);
    throw new Error('Valid 10-digit mobile number is required');
  }

  const user = await User.findOne({ mobileNumber });
  if (!user) {
    res.status(404);
    throw new Error('User not found with this mobile number');
  }

  const result = await generateAndSendOTP(mobileNumber);

  if (result.cooldown) {
    res.status(429);
    throw new Error(`Please wait ${result.waitTime} seconds before requesting another OTP`);
  }

  if (result.success) {
    res.status(200).json({ message: 'OTP sent successfully to your mobile number' });
  } else {
    res.status(500);
    throw new Error('Failed to send OTP via SMS gateway');
  }
});

// @desc    Reset Password
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = asyncHandler(async (req, res) => {
  const { mobileNumber, otp, newPassword } = req.body;

  if (!mobileNumber || !otp || !newPassword) {
    res.status(400);
    throw new Error('Mobile number, OTP, and new password are required');
  }
  
  if (newPassword.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters');
  }

  const record = await OTP.findOne({ mobileNumber, otp });

  if (!record) {
    res.status(400);
    throw new Error('Invalid or expired OTP');
  }

  const user = await User.findOne({ mobileNumber });
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  user.password = newPassword;
  await user.save();

  // Delete OTP after successful verification
  await OTP.deleteOne({ _id: record._id });

  res.status(200).json({ message: 'Password reset successfully' });
});

export { registerUser, loginUser, sendOtp, resendOtp, verifyOtp, forgotPassword, verifyResetOtp, resetPassword };
