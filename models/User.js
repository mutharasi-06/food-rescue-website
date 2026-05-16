// models/User.js
// Mongoose schema for all users: food providers, NGOs, and admins
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema(
  {
    // ── Common Fields ────────────────────────────────────────────────────────
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false, // Never return password in queries
    },
    role: {
      type: String,
      enum: ['provider', 'ngo', 'admin'],
      default: 'provider',
    },
    phone: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },

    // ── Provider-Specific ────────────────────────────────────────────────────
    businessType: {
      type: String,
      enum: ['restaurant', 'bakery', 'shop', 'other'],
    },

    // ── NGO-Specific ─────────────────────────────────────────────────────────
    // File paths stored after Multer upload
    ngoCertificate: {
      type: String, // Path to uploaded government registration certificate
    },
    idProof: {
      type: String, // Path to uploaded ID proof
    },
    // Admin approval status
    isApproved: {
      type: Boolean,
      default: false,
    },
    rejectionReason: {
      type: String,
    },
    approvedAt: {
      type: Date,
    },

    // ── Rating & Trust ───────────────────────────────────────────────────────
    rating: {
      average: { type: Number, default: 0 },
      count: { type: Number, default: 0 },
    },

    // ── Status ───────────────────────────────────────────────────────────────
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// ── Pre-save hook: Hash password before saving ────────────────────────────────
UserSchema.pre('save', async function (next) {
  // Only hash if password is modified/new
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ── Instance method: Compare entered password with stored hash ─────────────────
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
