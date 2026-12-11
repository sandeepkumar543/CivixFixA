import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const generateToken = (user) => {
  const secret = process.env.JWT_SECRET || 'civicfix_super_secret_jwt_key_2026_production_grade';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign(
    { userId: user._id, role: user.role.toLowerCase() },
    secret,
    { expiresIn }
  );
};

const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  };
};

const formatSafeUser = (user) => ({
  id: user._id,
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role.toLowerCase(),
  avatar: user.avatar || '',
  phone: user.phone || '',
  isActive: user.isActive
});

const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  const token = generateToken(user);

  res.cookie('civicfix_token', token, getCookieOptions());

  return res.status(statusCode).json(
    new ApiResponse(statusCode, { user: formatSafeUser(user), token }, message)
  );
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email and password are required fields');
  }

  // Check duplicate email
  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) {
    throw new ApiError(409, 'Email is already registered');
  }

  // SECURITY REQUIREMENT: Self-registration MUST ALWAYS assign role = "citizen"
  // Ignore/reject any passed role in request body to prevent role escalation
  const user = await User.create({
    name,
    email: email.toLowerCase().trim(),
    password,
    phone: phone || '',
    role: 'citizen'
  });

  return sendTokenResponse(user, 201, res, 'Registration successful');
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

  // Generic error to avoid revealing user existence vs incorrect password
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(401, 'Account is deactivated. Please contact support.');
  }

  return sendTokenResponse(user, 200, res, 'Login successful');
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return res.status(200).json(
    new ApiResponse(200, { user: formatSafeUser(user) }, 'Authenticated user profile retrieved')
  );
});

export const logout = asyncHandler(async (req, res) => {
  const { httpOnly, secure, sameSite } = getCookieOptions();
  res.clearCookie('civicfix_token', {
    httpOnly,
    secure,
    sameSite
  });

  return res.status(200).json(
    new ApiResponse(200, {}, 'Logged out successfully')
  );
});
