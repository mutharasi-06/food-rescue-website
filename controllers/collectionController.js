// controllers/collectionController.js
// Manages the pickup workflow: accept → pickedUp → completed
const Collection = require('../models/Collection');
const FoodListing = require('../models/FoodListing');

// ────────────────────────────────────────────────────────────────────────────
// @route   POST /api/collections/accept/:listingId
// @desc    NGO accepts a food listing
// @access  Private (NGO only, must be verified)
// ────────────────────────────────────────────────────────────────────────────
exports.acceptListing = async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.listingId);

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found.' });
    }

    // Only pending listings can be accepted
    if (listing.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Listing cannot be accepted — current status: ${listing.status}.`,
      });
    }

    // Check listing hasn't expired
    if (new Date() >= listing.expiryTime) {
      listing.status = 'expired';
      await listing.save();
      return res.status(400).json({ success: false, message: 'This food listing has already expired.' });
    }

    // Create collection record
    const collection = await Collection.create({
      listing: listing._id,
      ngo: req.user.id,
      provider: listing.provider,
      status: 'accepted',
      acceptedAt: new Date(),
    });

    // Update listing status
    listing.status = 'accepted';
    listing.acceptedBy = req.user.id;
    await listing.save();

    await collection.populate([
      { path: 'listing', select: 'title quantity unit expiryTime pickupLocation' },
      { path: 'ngo', select: 'name email phone' },
      { path: 'provider', select: 'name email phone address' },
    ]);

    res.status(201).json({ success: true, collection });
  } catch (error) {
    console.error('Accept listing error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   PUT /api/collections/:id/pickup
// @desc    NGO confirms food has been picked up (with optional photo proof)
// @access  Private (NGO only)
// ────────────────────────────────────────────────────────────────────────────
exports.confirmPickup = async (req, res) => {
  try {
    const collection = await Collection.findById(req.params.id);

    if (!collection) {
      return res.status(404).json({ success: false, message: 'Collection record not found.' });
    }

    // Only the NGO who accepted can confirm pickup
    if (collection.ngo.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    if (collection.status !== 'accepted') {
      return res.status(400).json({ success: false, message: 'Collection is not in accepted state.' });
    }

    collection.status = 'pickedUp';
    collection.pickedUpAt = new Date();
    collection.notes = req.body.notes || '';

    // Optional photo proof
    if (req.file) {
      collection.photoProof = req.file.filename;
    }

    await collection.save();

    // Update food listing status
    await FoodListing.findByIdAndUpdate(collection.listing, { status: 'pickedUp' });

    res.json({ success: true, collection, message: 'Pickup confirmed successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   PUT /api/collections/:id/complete
// @desc    Mark a collection as completed
// @access  Private (NGO or Provider)
// ────────────────────────────────────────────────────────────────────────────
exports.completeCollection = async (req, res) => {
  try {
    const collection = await Collection.findById(req.params.id);

    if (!collection) {
      return res.status(404).json({ success: false, message: 'Collection not found.' });
    }

    if (collection.status !== 'pickedUp') {
      return res.status(400).json({ success: false, message: 'Collection must be in pickedUp state to complete.' });
    }

    collection.status = 'completed';
    collection.completedAt = new Date();
    await collection.save();

    // Update food listing status
    await FoodListing.findByIdAndUpdate(collection.listing, { status: 'completed' });

    res.json({ success: true, collection, message: 'Collection marked as completed!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/collections/ngo
// @desc    Get all collections for the authenticated NGO
// @access  Private (NGO only)
// ────────────────────────────────────────────────────────────────────────────
exports.getNGOCollections = async (req, res) => {
  try {
    const collections = await Collection.find({ ngo: req.user.id })
      .populate('listing', 'title quantity unit expiryTime pickupLocation status image')
      .populate('provider', 'name email phone address rating')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: collections.length, collections });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/collections/provider
// @desc    Get all collections involving the authenticated provider's listings
// @access  Private (Provider only)
// ────────────────────────────────────────────────────────────────────────────
exports.getProviderCollections = async (req, res) => {
  try {
    const collections = await Collection.find({ provider: req.user.id })
      .populate('listing', 'title quantity unit expiryTime status image')
      .populate('ngo', 'name email phone rating')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: collections.length, collections });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
