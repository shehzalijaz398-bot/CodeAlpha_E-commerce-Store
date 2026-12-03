const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret } = require('../config/env');

/**
 * Resolve an authenticated user from the request by inspecting the Authorization
 * Bearer token and the HTTP-only `token` cookie. Trying every candidate prevents
 * a stale/orphaned cookie from shadowing a fresh valid Bearer token.
 * @param {import('express').Request} req
 * @returns {Promise<{ user: object|null, hadToken: boolean }>}
 */
const resolveAuthenticatedUser = async (req) => {
  const candidates = [];

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    const bearer = req.headers.authorization.slice(7).trim();
    if (bearer) candidates.push(bearer);
  }

  if (req.cookies && req.cookies.token) {
    const cookieToken = String(req.cookies.token).trim();
    if (cookieToken && !candidates.includes(cookieToken)) {
      candidates.push(cookieToken);
    }
  }

  if (candidates.length === 0) {
    return { user: null, hadToken: false };
  }

  const secret = getJwtSecret();
  if (!secret) {
    return { user: null, hadToken: true };
  }

  for (const token of candidates) {
    try {
      const decoded = jwt.verify(token, secret);
      if (!decoded || !decoded.id) continue;
      const user = await User.findById(decoded.id).select('-password');
      if (user) {
        return { user, hadToken: true };
      }
    } catch {
      // Try next token candidate
    }
  }

  return { user: null, hadToken: true };
};

/**
 * Protect private routes by verifying the JWT stored in the HTTP-only cookie
 * or Authorization Bearer header.
 */
const protect = async (req, res, next) => {
  try {
    const { user, hadToken } = await resolveAuthenticatedUser(req);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: hadToken
          ? 'Not authorized. Invalid or expired session.'
          : 'Not authorized. Please log in to continue.',
      });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Not authorized. Invalid or expired session.',
    });
  }
};

module.exports = { protect, resolveAuthenticatedUser };
