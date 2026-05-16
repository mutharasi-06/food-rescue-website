// routes/listings.js
const express = require('express');
const router = express.Router();
const {
  createListing,
  getListings,
  getMyListings,
  getListing,
  removeListing,
  getAllListings,
} = require('../controllers/listingController');
const { protect } = require('../middleware/auth');
const { authorize, requireVerifiedNGO } = require('../middleware/roleCheck');
const upload = require('../middleware/upload');

// ── Provider routes ───────────────────────────────────────────────────────────
router.post('/', protect, authorize('provider'), upload.single('image'), createListing);
router.get('/my', protect, authorize('provider'), getMyListings);

// ── NGO routes (must be verified) ────────────────────────────────────────────
router.get('/', protect, authorize('ngo', 'admin'), requireVerifiedNGO, getListings);

// ── Admin routes ──────────────────────────────────────────────────────────────
router.get('/all', protect, authorize('admin'), getAllListings);

// ── Shared routes ─────────────────────────────────────────────────────────────
router.get('/:id', protect, getListing);
router.delete('/:id', protect, authorize('provider', 'admin'), removeListing);

module.exports = router;
