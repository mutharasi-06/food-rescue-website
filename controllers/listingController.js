// controllers/listingController.js
// CRUD operations for food listings
const FoodListing = require('../models/FoodListing');

// ── Helper: Validate expiry time ──────────────────────────────────────────────
const MIN_SAFE_HOURS = 2; // Food must expire at least 2 hours from now

const isExpiryValid = (expiryTime) => {
  const now = new Date();
  const expiry = new Date(expiryTime);
  const diffHours = (expiry - now) / (1000 * 60 * 60);
  return diffHours >= MIN_SAFE_HOURS;
};

// ────────────────────────────────────────────────────────────────────────────
// @route   POST /api/listings
// @desc    Create a new food listing
// @access  Private (Provider only)
// ────────────────────────────────────────────────────────────────────────────
exports.createListing = async (req, res) => {
  try {
    const { title, description, quantity, unit, category, preparedAt, expiryTime, pickupLocation } = req.body;

    // 🛡️ Safety check: Reject expired or unsafe food
    if (!isExpiryValid(expiryTime)) {
      return res.status(400).json({
        success: false,
        message: `Food listing rejected: Expiry time must be at least ${MIN_SAFE_HOURS} hours from now for safety.`,
      });
    }

    const listingData = {
      title,
      description,
      quantity: parseFloat(quantity),
      unit,
      category,
      preparedAt: preparedAt || new Date(),
      expiryTime: new Date(expiryTime),
      pickupLocation: typeof pickupLocation === 'string' ? JSON.parse(pickupLocation) : pickupLocation,
      provider: req.user.id,
    };

    // Optional food image
    if (req.file) {
      listingData.image = req.file.filename;
    }

    const listing = await FoodListing.create(listingData);
    await listing.populate('provider', 'name email phone businessType address');

    res.status(201).json({ success: true, listing });
  } catch (error) {
    console.error('Create listing error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error creating food listing.' });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/listings
// @desc    Get all active (non-expired, non-removed) food listings
// @access  Private (Verified NGOs and Admins)
// ────────────────────────────────────────────────────────────────────────────
exports.getListings = async (req, res) => {
  try {
    const filter = { status: 'pending', expiryTime: { $gt: new Date() } };

    const listings = await FoodListing.find(filter)
      .populate('provider', 'name email phone businessType address rating')
      .sort({ expiryTime: 1 }); // Sort by soonest-to-expire first

    res.json({ success: true, count: listings.length, listings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/listings/my
// @desc    Get listings posted by the logged-in provider
// @access  Private (Provider only)
// ────────────────────────────────────────────────────────────────────────────
exports.getMyListings = async (req, res) => {
  try {
    const listings = await FoodListing.find({ provider: req.user.id })
      .populate('acceptedBy', 'name email phone rating')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: listings.length, listings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/listings/:id
// @desc    Get a single listing by ID
// @access  Private
// ────────────────────────────────────────────────────────────────────────────
exports.getListing = async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id)
      .populate('provider', 'name email phone businessType address rating')
      .populate('acceptedBy', 'name email phone rating');

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Food listing not found.' });
    }

    res.json({ success: true, listing });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   DELETE /api/listings/:id
// @desc    Delete/remove a listing (provider can remove own; admin can remove any)
// @access  Private (Provider or Admin)
// ────────────────────────────────────────────────────────────────────────────
exports.removeListing = async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Food listing not found.' });
    }

    // Ownership check for providers
    if (req.user.role === 'provider' && listing.provider.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to remove this listing.' });
    }

    listing.status = 'removed';
    await listing.save();

    res.json({ success: true, message: 'Listing removed successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/listings/all (admin)
// @desc    Get ALL listings (for admin view)
// @access  Private (Admin only)
// ────────────────────────────────────────────────────────────────────────────
exports.getAllListings = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};

    const listings = await FoodListing.find(filter)
      .populate('provider', 'name email phone businessType')
      .populate('acceptedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: listings.length, listings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
