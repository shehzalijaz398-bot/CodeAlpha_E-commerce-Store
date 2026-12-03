const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../config/env');

/**
 * Determine whether the current request arrived over HTTPS.
 * Keeping `secure` false on plain HTTP localhost prevents browsers from rejecting
 * HTTP-only session cookies during local testing even when NODE_ENV=production.
 */
const isSecureRequest = (req) => {
  if (process.env.COOKIE_SECURE === 'true') return true;
  if (!req) return false;
  return Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
};

const getAuthCookieOptions = (req) => ({
  httpOnly: true,
  secure: isSecureRequest(req),
  sameSite: 'lax',
  path: '/',
});

/**
 * Generates a signed JWT for the given user ID and attaches it as an HTTP-only cookie.
 * @param {import('express').Response} res
 * @param {string} userId
 * @param {import('express').Request} [req]
 * @returns {string} Signed JWT token
 */
const generateTokenAndSetCookie = (res, userId, req) => {
  const secret = getJwtSecret();

  const expiresIn = process.env.JWT_EXPIRE || '7d';
  const token = jwt.sign({ id: userId }, secret, { expiresIn });

  res.cookie('token', token, {
    ...getAuthCookieOptions(req),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return token;
};

/**
 * Clears the authentication HTTP-only cookie using matching cookie attributes.
 * @param {import('express').Response} res
 * @param {import('express').Request} [req]
 */
const clearAuthCookie = (res, req) => {
  res.cookie('token', '', {
    ...getAuthCookieOptions(req),
    expires: new Date(0),
  });
};

module.exports = generateTokenAndSetCookie;
module.exports.clearAuthCookie = clearAuthCookie;
module.exports.getAuthCookieOptions = getAuthCookieOptions;
