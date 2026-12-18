const express = require('express');
const User = require('../models/User');
const { requireAuth, signToken } = require('../middleware/auth');
const { asyncHandler } = require('../utils/helpers');

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** POST /api/auth/register - public registration always creates a CUSTOMER. */
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password, phone } = req.body || {};
    const errors = {};
    if (!name || !name.trim()) errors.name = 'Full name is required.';
    if (!email || !EMAIL_RE.test(email)) errors.email = 'A valid email address is required.';
    if (!password || password.length < 6) errors.password = 'Password must be at least 6 characters.';
    if (!phone || !phone.trim()) errors.phone = 'Phone number is required.';
    if (Object.keys(errors).length) return res.status(400).json({ message: 'Please fix the highlighted fields.', errors });

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) return res.status(409).json({ message: 'An account with this email already exists.' });

    // Role is intentionally ignored from the payload: public signup is customer-only.
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: phone.trim(),
      role: 'CUSTOMER',
    });

    res.status(201).json({ message: 'Account created successfully.', token: signToken(user), user: user.toPublic() });
  })
);

/** POST /api/auth/login */
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !user.password) return res.status(401).json({ message: 'Invalid email or password.' });

    const ok = await user.comparePassword(password);
    if (!ok) return res.status(401).json({ message: 'Invalid email or password.' });
    if (user.status === 'INACTIVE') {
      return res.status(403).json({ message: 'Your account has been deactivated. Contact the administrator.' });
    }

    res.json({ message: 'Welcome back!', token: signToken(user), user: user.toPublic() });
  })
);

/**
 * POST /api/auth/google
 * Verifies a Google ID token when GOOGLE_CLIENT_ID is configured.
 * The client uses Google Identity Services and posts the credential here.
 */
router.post(
  '/google',
  asyncHandler(async (req, res) => {
    const { credential } = req.body || {};
    if (!credential) return res.status(400).json({ message: 'Google credential is required.' });
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({ message: 'Google sign-in is not configured on this server yet.' });
    }

    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    if (!response.ok) return res.status(401).json({ message: 'Google sign-in failed. Please try again.' });
    const profile = await response.json();
    if (profile.aud !== process.env.GOOGLE_CLIENT_ID || profile.email_verified !== 'true') {
      return res.status(401).json({ message: 'Google token is not valid for this application.' });
    }

    let user = await User.findOne({ email: profile.email.toLowerCase() });
    if (!user) {
      user = await User.create({
        name: profile.name || profile.email.split('@')[0],
        email: profile.email.toLowerCase(),
        provider: 'google',
        role: 'CUSTOMER',
      });
    }
    if (user.status === 'INACTIVE') {
      return res.status(403).json({ message: 'Your account has been deactivated. Contact the administrator.' });
    }

    res.json({ message: 'Signed in with Google.', token: signToken(user), user: user.toPublic() });
  })
);

/** GET /api/auth/me */
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user.toPublic() });
  })
);

/** PUT /api/auth/profile */
router.put(
  '/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { name, phone, address, city, avatar } = req.body || {};
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (phone !== undefined) updates.phone = phone;
    if (address !== undefined) updates.address = address;
    if (city !== undefined) updates.city = city;
    if (avatar !== undefined) updates.avatar = avatar;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ message: 'Profile updated.', user: user.toPublic() });
  })
);

/** PUT /api/auth/password */
router.put(
  '/password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }
    const user = await User.findById(req.user._id).select('+password');
    if (user.password) {
      const ok = await user.comparePassword(currentPassword || '');
      if (!ok) return res.status(400).json({ message: 'Current password is incorrect.' });
    }
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  })
);

module.exports = router;
