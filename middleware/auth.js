const jwt  = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Requires a valid JWT cookie. Redirects to /login if missing/invalid.
 */
const requireAuth = async (req, res, next) => {
  const token = req.cookies.token;
  if (!token) return res.redirect('/login');

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await User.findById(decoded.id);
    if (!user) {
      res.clearCookie('token');
      return res.redirect('/login');
    }
    req.user = user;
    next();
  } catch (err) {
    res.clearCookie('token');
    return res.redirect('/login');
  }
};

/**
 * Silently attaches user to req if a valid token exists — no redirect.
 * Used on public pages to personalise rendering without blocking access.
 */
const optionalAuth = async (req, res, next) => {
  const token = req.cookies.token;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id);
    } catch (_) { /* ignore */ }
  }
  next();
};

module.exports = { requireAuth, optionalAuth };
