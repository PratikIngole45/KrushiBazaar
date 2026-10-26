import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import FarmerProfile from '../models/FarmerProfile.js';
import BuyerProfile from '../models/BuyerProfile.js';
import generateToken from '../utils/generateToken.js';
import OTP from '../models/OTP.js';
import { sendOTPEmail } from '../services/emailService.js';

// Helper to generate unique Krushi ID
const generateKrushiId = (role) => {
  const prefixMap = {
    farmer: 'FAR',
    buyer: 'BUY',
    society: 'SOC',
    industry: 'IND',
    admin: 'ADM'
  };
  const prefix = prefixMap[role] || 'USR';
  
  // Generate 7 random digits to make total length 10 (3 prefix + 7 digits)
  const randomNumbers = Math.floor(1000000 + Math.random() * 9000000).toString();
  return `${prefix}${randomNumbers}`;
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = asyncHandler(async (req, res) => {
  const { mobileNumber, email, password, role, name, state, district, taluka, village, companyName, buyerType, businessAddress, pinCode, tradeLicenseNo, gstNumber, societyType, establishmentYear, designation } = req.body;

  if (role === 'admin') {
    res.status(403);
    throw new Error('Public registration of Admin accounts is forbidden.');
  }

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

  // Generate a guaranteed unique Krushi ID
  let krushiId = generateKrushiId(role);
  let isUnique = false;
  while (!isUnique) {
    const existingId = await User.findOne({ krushiId });
    if (existingId) {
      krushiId = generateKrushiId(role);
    } else {
      isUnique = true;
    }
  }

  // Create base user
  const user = await User.create({
    name,
    companyName,
    krushiId,
    registrationDetails: {
      societyRegNo: req.body.societyRegNo,
      gstNumber: gstNumber || req.body.gstNumber,
      tradeLicenseNo: tradeLicenseNo,
      industryType: req.body.industryType,
      societyType,
      establishmentYear,
      designation
    },
    state,
    district,
    taluka,
    village,
    businessAddress,
    pinCode,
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
          gstNumber: gstNumber || req.body.gstNumber,
          businessLicense: tradeLicenseNo,
          address: { 
            state, 
            district, 
            taluka,
            fullAddress: businessAddress,
            pincode: pinCode
          }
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
      krushiId: user.krushiId,
      mobileNumber: user.mobileNumber,
      email: user.email,
      role: user.role,
      name: name,
      state: user.state,
      district: user.district,
      taluka: user.taluka,
      village: user.village,
      preferences: user.preferences,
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

  if (!loginId || !password || typeof loginId !== 'string' || typeof password !== 'string') {
    res.status(400);
    throw new Error('Please provide valid email/mobile and password');
  }

  const trimmedLoginId = loginId.trim();
  const lowerLoginId = trimmedLoginId.toLowerCase();
  const searchCriteria = [
    { email: lowerLoginId },
    { email: trimmedLoginId },
    { mobileNumber: trimmedLoginId }
  ];

  // Handle common typo like gmaol.com -> gmail.com
  if (lowerLoginId.includes('@gmaol.com')) {
    searchCriteria.push({ email: lowerLoginId.replace('@gmaol.com', '@gmail.com') });
  } else if (lowerLoginId.includes('@gmail.com')) {
    searchCriteria.push({ email: lowerLoginId.replace('@gmail.com', '@gmaol.com') });
  }

  // Find ALL users by either email or mobileNumber (since mobileNumber is not unique)
  const users = await User.find({ $or: searchCriteria }).select('+password');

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
      name = validUser.name || 'Admin';
    } else if (validUser.role === 'society' || validUser.role === 'industry') {
      name = validUser.name || 'User';
    }

    res.json({
      _id: validUser._id,
      krushiId: validUser.krushiId,
      mobileNumber: validUser.mobileNumber,
      email: validUser.email,
      role: validUser.role,
      name: name,
      companyName: validUser.companyName || profileData?.companyName || '',
      businessAddress: validUser.businessAddress || profileData?.address?.fullAddress || '',
      pinCode: validUser.pinCode || profileData?.address?.pincode || '',
      gstNumber: validUser.registrationDetails?.gstNumber || profileData?.gstNumber || '',
      tradeLicenseNo: validUser.registrationDetails?.tradeLicenseNo || profileData?.businessLicense || '',
      societyRegNo: validUser.registrationDetails?.societyRegNo || '',
      societyType: validUser.registrationDetails?.societyType || '',
      establishmentYear: validUser.registrationDetails?.establishmentYear || '',
      designation: validUser.registrationDetails?.designation || '',
      state: validUser.state || profileData?.address?.state || '',
      district: validUser.district || profileData?.address?.district || '',
      taluka: validUser.taluka || profileData?.address?.taluka || '',
      village: validUser.village || profileData?.address?.village || '',
      profileImage: validUser.profileImage || '',
      preferences: validUser.preferences,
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
    // DO NOT delete OTP here. It needs to remain for the final resetPassword step.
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

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (user) {
    user.name = req.body.name || user.name;
    user.mobileNumber = req.body.mobileNumber || user.mobileNumber;
    user.state = req.body.state || user.state;
    user.district = req.body.district || user.district;
    user.taluka = req.body.taluka || user.taluka;
    user.village = req.body.village || user.village;
    user.businessAddress = req.body.businessAddress || user.businessAddress;
    user.pinCode = req.body.pinCode || user.pinCode;
    
    if (req.body.profileImage) {
      user.profileImage = req.body.profileImage;
    }

    if (!user.companyName && req.body.companyName) user.companyName = req.body.companyName;
    
    if (!user.registrationDetails) user.registrationDetails = {};
    if (!user.registrationDetails.gstNumber && req.body.gstNumber) user.registrationDetails.gstNumber = req.body.gstNumber;
    if (!user.registrationDetails.tradeLicenseNo && req.body.tradeLicenseNo) user.registrationDetails.tradeLicenseNo = req.body.tradeLicenseNo;
    if (!user.registrationDetails.societyRegNo && req.body.societyRegNo) user.registrationDetails.societyRegNo = req.body.societyRegNo;
    if (!user.registrationDetails.societyType && req.body.societyType) user.registrationDetails.societyType = req.body.societyType;
    if (!user.registrationDetails.establishmentYear && req.body.establishmentYear) user.registrationDetails.establishmentYear = req.body.establishmentYear;
    
    // Always allow designation update or lock it once set? The user didn't explicitly say to lock designation. So we allow editing if they send it. Wait, the user said: "and their make lock on company name, registration no/ license no, email, agricultural type, year of registration, and other are editable." So designation is editable.
    if (req.body.designation) user.registrationDetails.designation = req.body.designation;

    
    // Explicitly ignore email, role, krushiId changes
    
    const updatedUser = await user.save();

    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      companyName: updatedUser.companyName,
      email: updatedUser.email,
      mobileNumber: updatedUser.mobileNumber,
      role: updatedUser.role,
      krushiId: updatedUser.krushiId,
      state: updatedUser.state,
      district: updatedUser.district,
      taluka: updatedUser.taluka,
      village: updatedUser.village,
      businessAddress: updatedUser.businessAddress,
      pinCode: updatedUser.pinCode,
      gstNumber: updatedUser.registrationDetails?.gstNumber || '',
      tradeLicenseNo: updatedUser.registrationDetails?.tradeLicenseNo || '',
      societyRegNo: updatedUser.registrationDetails?.societyRegNo || '',
      societyType: updatedUser.registrationDetails?.societyType || '',
      establishmentYear: updatedUser.registrationDetails?.establishmentYear || '',
      designation: updatedUser.registrationDetails?.designation || '',
      profileImage: updatedUser.profileImage || '',
      preferences: updatedUser.preferences,
      token: req.headers.authorization.split(' ')[1]
    });
  } else {
    res.status(404);
    throw new Error('User not found');
  }
});
// @desc    Update user preferences
// @route   PUT /api/auth/preferences
// @access  Private
const updatePreferences = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (user) {
    if (req.body.pushNotifications !== undefined) user.preferences.pushNotifications = req.body.pushNotifications;
    if (req.body.emailUpdates !== undefined) user.preferences.emailUpdates = req.body.emailUpdates;
    
    await user.save();
    res.json({ preferences: user.preferences });
  } else {
    res.status(404);
    throw new Error('User not found');
  }
});

// @desc    Update password
// @route   PUT /api/auth/update-password
// @access  Private
const updatePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');

  if (user) {
    const { currentPassword, newPassword } = req.body;
    
    if (!(await user.matchPassword(currentPassword))) {
      res.status(401);
      throw new Error('Incorrect current password');
    }
    
    if (newPassword.length < 6) {
      res.status(400);
      throw new Error('New password must be at least 6 characters');
    }
    
    user.password = newPassword;
    await user.save();
    
    res.json({ message: 'Password updated successfully' });
  } else {
    res.status(404);
    throw new Error('User not found');
  }
});

export { registerUser, loginUser, sendOtp, resendOtp, verifyOtp, forgotPassword, verifyResetOtp, resetPassword, updateProfile, updatePreferences, updatePassword };
