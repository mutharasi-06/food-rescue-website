// models/Collection.js
// Tracks the food pickup workflow between NGO and Provider
const mongoose = require('mongoose');

const CollectionSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodListing',
      required: true,
    },
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // ── Status ────────────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['pending', 'accepted', 'pickedUp', 'completed', 'cancelled'],
      default: 'pending',
    },

    // ── Timestamps for workflow steps ─────────────────────────────────────────
    acceptedAt: { type: Date },
    pickedUpAt: { type: Date },
    completedAt: { type: Date },

    // ── Pickup Confirmation ───────────────────────────────────────────────────
    // Optional photo proof uploaded by NGO at pickup
    photoProof: {
      type: String,
    },

    // Notes from the NGO (optional)
    notes: {
      type: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Collection', CollectionSchema);
