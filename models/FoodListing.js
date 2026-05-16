// models/FoodListing.js
// Schema for surplus food posted by providers
const mongoose = require('mongoose');

const FoodListingSchema = new mongoose.Schema(
  {
    // ── Food Details ──────────────────────────────────────────────────────────
    title: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.1, 'Quantity must be greater than 0'],
    },
    unit: {
      type: String,
      enum: ['kg', 'g', 'liters', 'portions', 'boxes', 'pieces'],
      default: 'kg',
    },
    category: {
      type: String,
      enum: ['cooked', 'raw', 'packaged', 'beverages', 'bakery', 'other'],
      default: 'other',
    },

    // ── Time Fields ───────────────────────────────────────────────────────────
    preparedAt: {
      type: Date,
      required: [true, 'Preparation time is required'],
    },
    expiryTime: {
      type: Date,
      required: [true, 'Expiry time is required'],
    },

    // ── Location ──────────────────────────────────────────────────────────────
    pickupLocation: {
      address: { type: String, required: true },
      lat: { type: Number },   // Latitude for map support
      lng: { type: Number },   // Longitude for map support
    },

    // ── Relationships ─────────────────────────────────────────────────────────
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    acceptedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    // ── Status Workflow ───────────────────────────────────────────────────────
    // pending → accepted → pickedUp → completed | expired | removed
    status: {
      type: String,
      enum: ['pending', 'accepted', 'pickedUp', 'completed', 'expired', 'removed'],
      default: 'pending',
    },

    // ── Safety Fields ─────────────────────────────────────────────────────────
    // Minimum safe consumption window in hours (default 2 hours)
    minSafeWindowHours: {
      type: Number,
      default: 2,
    },

    // Image of the food (optional)
    image: {
      type: String,
    },
  },
  { timestamps: true }
);

// ── Virtual: Is this listing still valid? ─────────────────────────────────────
FoodListingSchema.virtual('isExpired').get(function () {
  return new Date() >= this.expiryTime;
});

// ── Virtual: Minutes remaining until expiry ───────────────────────────────────
FoodListingSchema.virtual('minutesRemaining').get(function () {
  const diff = this.expiryTime - new Date();
  return Math.max(0, Math.floor(diff / 60000));
});

// Enable virtuals in JSON output
FoodListingSchema.set('toJSON', { virtuals: true });
FoodListingSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('FoodListing', FoodListingSchema);
