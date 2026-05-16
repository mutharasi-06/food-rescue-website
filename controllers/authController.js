// controllers/authController.js
// Handles user registration, login, and current user retrieval
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// ── Helper: Generate JWT token ────────────────────────────────────────────────
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// ────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/register
// @desc    Register a new user (provider or NGO)
// @access  Public
// ────────────────────────────────────────────────────────────────────────────
exports.register = async (req, res) => {
  try {
    const { name, email, password, role, phone, address, businessType } = req.body;

    // Validate role — admin cannot self-register
    if (role === 'admin') {
      return res.status(400).json({ success: false, message: 'Admin accounts cannot be self-registered.' });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered.' });
    }

    // Build user data object
    const userData = { name, email, password, role, phone, address };

    // Provider-specific field
    if (role === 'provider' && businessType) {
      userData.businessType = businessType;
    }

    // NGO-specific: attach uploaded file paths
    if (role === 'ngo') {
      if (req.files) {
        if (req.files.ngoCertificate) {
          userData.ngoCertificate = req.files.ngoCertificate[0].filename;
        }
        if (req.files.idProof) {
          userData.idProof = req.files.idProof[0].filename;
        }
      }
      // NGO starts as NOT approved — admin must verify
      userData.isApproved = false;
    }

    const user = await User.create(userData);

    // For NGOs, don't issue token yet — they must wait for admin approval
    if (role === 'ngo') {
      return res.status(201).json({
        success: true,
        message: 'NGO account created. Please wait for admin verification before logging in.',
      });
    }

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error during registration.' });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/login
// @desc    Login user and return JWT
// @access  Public
// ────────────────────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password.' });
    }

    // Find user and include password for comparison
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Block unverified NGOs from logging in
    if (user.role === 'ngo' && !user.isApproved) {
      return res.status(403).json({
        success: false,
        message: 'Your NGO account is pending admin approval. You will be notified once verified.',
      });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
        rating: user.rating,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/auth/me
// @desc    Get current logged-in user's profile
// @access  Private
// ────────────────────────────────────────────────────────────────────────────
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/create-admin
// @desc    Create initial admin account (run once, then disable)
// @access  Public (should be secured in production)
// ────────────────────────────────────────────────────────────────────────────
exports.createAdmin = async (req, res) => {
  try {
    const existing = await User.findOne({ role: 'admin' });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Admin already exists.' });
    }

    const admin = await User.create({
      name: req.body.name || 'System Admin',
      email: req.body.email || 'admin@foodrescue.com',
      password: req.body.password || 'Admin@123',
      role: 'admin',
      isApproved: true,
    });

    const token = generateToken(admin._id);
    res.status(201).json({ success: true, token, message: 'Admin account created successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
