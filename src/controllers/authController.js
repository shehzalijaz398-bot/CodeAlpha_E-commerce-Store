const { validationResult } = require('express-validator');
const User = require('../models/User');
const generateTokenAndSetCookie = require('../utils/generateToken');
const { clearAuthCookie } = require('../utils/generateToken');
const { resolveAuthenticatedUser } = require('../middleware/authMiddleware');

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
});

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
        errors: errors.array(),
      });
    }

    const { name, email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });

    const token = generateTokenAndSetCookie(res, user._id, req);

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate user & set HTTP-only JWT cookie
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
        errors: errors.array(),
      });
    }

    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = generateTokenAndSetCookie(res, user._id, req);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Logout user & clear HTTP-only cookie
 * @route   POST /api/auth/logout
 * @access  Public
 */
const logout = (req, res) => {
  clearAuthCookie(res, req);

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

/**
 * @desc    Get current authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = (req, res) => {
  return res.status(200).json({
    success: true,
    user: formatUser(req.user),
  });
};

/**
 * @desc    Check current session status without triggering 401 console errors
 * @route   GET /api/auth/session
 * @access  Public
 */
const getSession = async (req, res) => {
  try {
    const { user, hadToken } = await resolveAuthenticatedUser(req);
    if (!user) {
      if (hadToken && req.cookies && req.cookies.token) {
        clearAuthCookie(res, req);
      }
      return res.status(200).json({ success: true, authenticated: false, user: null });
    }

    return res.status(200).json({
      success: true,
      authenticated: true,
      user: formatUser(user),
    });
  } catch {
    return res.status(200).json({ success: true, authenticated: false, user: null });
  }
};

module.exports = { register, login, logout, getMe, getSession };
