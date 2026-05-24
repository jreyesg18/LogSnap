const jwt  = require('jsonwebtoken');
const User = require('../models/User');

// ── GET /login ───────────────────────────────────────────────────────────────
exports.showLogin = (req, res) => {
  if (req.cookies.token) return res.redirect('/dashboard');
  res.render('auth/login', {
    title:   'Sign In',
    error:   req.query.error   || null,
    success: req.query.success || null,
  });
};

// ── POST /login ──────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.render('auth/login', {
      title: 'Sign In',
      error: 'Please fill in all fields.',
      success: null,
    });
  }

  try {
    const user = await User.findByEmail(email.toLowerCase().trim());
    if (!user) {
      return res.render('auth/login', {
        title: 'Sign In',
        error: 'Invalid email or password.',
        success: null,
      });
    }

    const valid = await User.verifyPassword(password, user.password_hash);
    if (!valid) {
      return res.render('auth/login', {
        title: 'Sign In',
        error: 'Invalid email or password.',
        success: null,
      });
    }

    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.cookie('token', token, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge:   7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.redirect('/dashboard');
  } catch (err) {
    console.error('[auth] login error:', err);
    res.render('auth/login', {
      title: 'Sign In',
      error: 'Something went wrong. Please try again.',
      success: null,
    });
  }
};

// ── GET /register ────────────────────────────────────────────────────────────
exports.showRegister = (req, res) => {
  if (req.cookies.token) return res.redirect('/dashboard');
  res.render('auth/register', { title: 'Create Account', error: null });
};

// ── POST /register ───────────────────────────────────────────────────────────
exports.register = async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;

  if (!name || !email || !password) {
    return res.render('auth/register', {
      title: 'Create Account',
      error: 'Please fill in all fields.',
    });
  }
  if (password !== confirmPassword) {
    return res.render('auth/register', {
      title: 'Create Account',
      error: 'Passwords do not match.',
    });
  }
  if (password.length < 8) {
    return res.render('auth/register', {
      title: 'Create Account',
      error: 'Password must be at least 8 characters.',
    });
  }

  try {
    const existing = await User.findByEmail(email.toLowerCase().trim());
    if (existing) {
      return res.render('auth/register', {
        title: 'Create Account',
        error: 'An account with that email already exists.',
      });
    }

    await User.create({ name: name.trim(), email: email.toLowerCase().trim(), password });
    res.redirect('/login?success=Account+created!+Please+sign+in.');
  } catch (err) {
    console.error('[auth] register error:', err);
    res.render('auth/register', {
      title: 'Create Account',
      error: 'Something went wrong. Please try again.',
    });
  }
};

// ── GET /logout ──────────────────────────────────────────────────────────────
exports.logout = (req, res) => {
  res.clearCookie('token');
  res.redirect('/login');
};
