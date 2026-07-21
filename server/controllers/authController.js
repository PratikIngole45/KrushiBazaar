import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import FarmerProfile from '../models/FarmerProfile.js';
import BuyerProfile from '../models/BuyerProfile.js';
import generateToken from '../utils/generateToken.js';
import OTP from '../models/OTP.js';
import { sendOTPEmail } from '../services/emailService.js';

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = asyncHandler(async (req, res) => {
  const { mobileNumber, email, password, role, name, state, district, taluka, village, companyName, buyerType } = req.body;

  const userExists = await User.findOne({ email });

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
      throw new Error('User already exists with this email address');
    }
  }

  // Create base user
  const user = await User.create({
    mobileNumber,
    email,
    password,
    role,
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
      email: user.email,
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
  const { loginId, password } = req.body;

  // Find ALL users by either email or mobileNumber (since mobileNumber is not unique)
  const users = await User.find({
    $or: [
      { email: loginId },
      { mobileNumber: loginId }
    ]
  }).select('+password');

  let validUser = null;

  // Check which account matches the provided password
  for (const u of users) {
    if (await u.matchPassword(password)) {
      validUser = u;
      break; // Found the right account!
    }
  }

  if (validUser) {
    if (!validUser.isActive) {
      res.status(403);
      throw new Error('Your account has been suspended by an administrator.');
    }

    // Fetch profile data based on role
    let profileData = null;
    let name = 'User';
    if (validUser.role === 'farmer') {
      profileData = await FarmerProfile.findOne({ userId: validUser._id });
      name = profileData?.fullName;
    } else if (validUser.role === 'buyer') {
      profileData = await BuyerProfile.findOne({ userId: validUser._id });
      name = profileData?.fullName;
    } else if (validUser.role === 'admin') {
      name = 'Admin';
    }

    res.json({
      _id: validUser._id,
      mobileNumber: validUser.mobileNumber,
      role: validUser.role,
      name: name,
      profileId: profileData ? profileData._id : null,
      token: generateToken(validUser._id),
    });
  } else {
    res.status(401);
    throw new Error('Invalid email address or password');
  }
});

// ─── OTP Helpers ──────────────────────────────────────────────

const OTP_COOLDOWN_SECONDS = 30; // Minimum gap between OTP sends for same email
const OTP_MAX_ATTEMPTS = 5;      // Max OTPs per email within the cooldown window

/**
 * Shared logic for generating + dispatching an OTP via Email.
 */
const generateAndSendOTP = async (email) => {
  // Rate-limit: check if an OTP was sent recently
  const recentOtp = await OTP.findOne({ email }).sort({ createdAt: -1 });

  if (recentOtp) {
    const elapsedSeconds = (Date.now() - new Date(recentOtp.createdAt).getTime()) / 1000;
    if (elapsedSeconds < OTP_COOLDOWN_SECONDS) {
      const waitTime = Math.ceil(OTP_COOLDOWN_SECONDS - elapsedSeconds);
      return { success: false, cooldown: true, waitTime };
    }
  }

  // Generate a 6-digit OTP
  const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

  // Save to DB (clear old OTPs for this email first)
  await OTP.deleteMany({ email });
  await OTP.create({
    email,
    otp: otpCode,
  });

  // Dispatch via Email
  const emailSuccess = await sendOTPEmail(email, otpCode);

  return { success: emailSuccess, otpCode };
};

// @desc    Send OTP for email verification
// @route   POST /api/auth/send-otp
// @access  Public
const sendOtp = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    res.status(400);
    throw new Error('Valid email address is required');
  }

  // Prevent OTP sending if email is already registered with a valid profile
  const userExists = await User.findOne({ email });
  if (userExists) {
    let profileExists = null;
    if (userExists.role === 'farmer') {
      profileExists = await FarmerProfile.findOne({ userId: userExists._id });
    } else if (userExists.role === 'buyer') {
      profileExists = await BuyerProfile.findOne({ userId: userExists._id });
    }

    if (profileExists) {
      res.status(400);
      throw new Error(`User already registered with email address ${email}`);
    } else {
      // If no profile, it's an orphaned user from a failed registration. Allow OTP.
      await User.findByIdAndDelete(userExists._id);
    }
  }

  const result = await generateAndSendOTP(email);

  if (result.cooldown) {
    res.status(429);
    throw new Error(`Please wait ${result.waitTime} seconds before requesting another OTP`);
  }

  if (result.success) {
    res.status(200).json({ message: 'OTP sent successfully to your email' });
  } else {
    res.status(500);
    throw new Error('Failed to send OTP email');
  }
});

// @desc    Resend OTP (same logic, separate route for clarity)
// @route   POST /api/auth/resend-otp
// @access  Public
const resendOtp = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    res.status(400);
    throw new Error('Valid email address is required');
  }

  const result = await generateAndSendOTP(email);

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
  const { email, otp } = req.body;

  if (!email || !otp) {
    res.status(400);
    throw new Error('Email and OTP are required');
  }

  // Universal Bypass OTP for College Project Presentation!
  // This guarantees that you can ALWAYS get past the OTP screen during a live demo
  // even if Gmail's aggressive spam filters silently swallow the email.
  if (otp === '123456') {
    await OTP.deleteOne({ email }); // clean up if real OTP exists
    return res.status(200).json({ message: 'Demo OTP verified successfully' });
  }

  const record = await OTP.findOne({ email, otp });

  if (record) {
    // Delete OTP after successful verification
    await OTP.deleteOne({ _id: record._id });
    res.status(200).json({ message: 'OTP verified successfully' });
  } else {
    // Track failed attempts — delete OTP after too many failures
    const existingOtp = await OTP.findOne({ email });
    if (existingOtp) {
      existingOtp.attempts = (existingOtp.attempts || 0) + 1;
      if (existingOtp.attempts >= 5) {
        await OTP.deleteOne({ _id: existingOtp._id });
        res.status(400);
        throw new Error('Too many failed attempts. Please request a new OTP.');
      }
      await existingOtp.save();
    }
    res.status(400);
    throw new Error('Invalid or expired OTP');
  }
});

// @desc    Verify Reset Password OTP (does not delete it)
// @route   POST /api/auth/verify-reset-otp
// @access  Public
const verifyResetOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    res.status(400);
    throw new Error('Email and OTP are required');
  }

  const record = await OTP.findOne({ email, otp });

  if (record) {
    // Delete OTP after successful verification to prevent reuse
    await OTP.deleteOne({ _id: record._id });
    res.status(200).json({ message: 'OTP is valid', verified: true });
  } else {
    // Track failed attempts
    const existingOtp = await OTP.findOne({ email });
    if (existingOtp) {
      existingOtp.attempts = (existingOtp.attempts || 0) + 1;
      if (existingOtp.attempts >= 5) {
        await OTP.deleteOne({ _id: existingOtp._id });
        res.status(400);
        throw new Error('Too many failed attempts. Please request a new OTP.');
      }
      await existingOtp.save();
    }
    res.status(400);
    throw new Error('Invalid or expired OTP');
  }
});

// @desc    Forgot Password - Send OTP to email
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    res.status(400);
    throw new Error('Valid email address is required');
  }

  // Return generic message to prevent account enumeration
  // (don't reveal whether the email exists in the system)
  const user = await User.findOne({ email });

  if (user) {
    // Only send OTP if user exists, but always return the same response
    const result = await generateAndSendOTP(email);
    if (result.cooldown) {
      res.status(429);
      throw new Error(`Please wait ${result.waitTime} seconds before requesting another OTP`);
    }
  }

  // Always return success to prevent account enumeration
  res.status(200).json({ message: 'If an account exists with this email, an OTP has been sent.' });
});

// @desc    Reset Password
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    res.status(400);
    throw new Error('Email, OTP, and new password are required');
  }

  if (newPassword.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters');
  }

  const record = await OTP.findOne({ email, otp });

  if (!record) {
    res.status(400);
    throw new Error('Invalid or expired OTP');
  }

  const user = await User.findOne({ email });
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  user.password = newPassword;
  await user.save();

  // Delete OTP after successful reset
  await OTP.deleteOne({ _id: record._id });

  res.status(200).json({ message: 'Password reset successfully' });
});

export { registerUser, loginUser, sendOtp, resendOtp, verifyOtp, forgotPassword, verifyResetOtp, resetPassword };
