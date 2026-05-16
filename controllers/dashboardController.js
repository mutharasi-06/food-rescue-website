// controllers/dashboardController.js
// Aggregated statistics for per-role dashboards
const FoodListing = require('../models/FoodListing');
const Collection = require('../models/Collection');
const User = require('../models/User');
const Rating = require('../models/Rating');

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/dashboard/provider
// @desc    Provider dashboard stats
// @access  Private (Provider)
// ────────────────────────────────────────────────────────────────────────────
exports.providerDashboard = async (req, res) => {
  try {
    const providerId = req.user.id;

    const [activeListings, completedListings, expiredListings, pickups, ratings] = await Promise.all([
      FoodListing.countDocuments({ provider: providerId, status: 'pending', expiryTime: { $gt: new Date() } }),
      FoodListing.countDocuments({ provider: providerId, status: 'completed' }),
      FoodListing.countDocuments({ provider: providerId, status: 'expired' }),
      Collection.countDocuments({ provider: providerId, status: 'completed' }),
      Rating.find({ ratee: providerId }).sort({ createdAt: -1 }).limit(5).populate('rater', 'name role'),
    ]);

    // Total food saved (from completed listings)
    const foodSaved = await FoodListing.aggregate([
      { $match: { provider: req.user._id, status: 'completed', unit: 'kg' } },
      { $group: { _id: null, total: { $sum: '$quantity' } } },
    ]);

    // Recent listings
    const recentListings = await FoodListing.find({ provider: providerId })
      .populate('acceptedBy', 'name email rating')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      stats: {
        activeListings,
        completedListings,
        expiredListings,
        totalPickups: pickups,
        totalFoodSavedKg: foodSaved[0]?.total || 0,
      },
      recentListings,
      recentRatings: ratings,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/dashboard/ngo
// @desc    NGO dashboard stats
// @access  Private (NGO)
// ────────────────────────────────────────────────────────────────────────────
exports.ngoDashboard = async (req, res) => {
  try {
    const ngoId = req.user.id;

    const [accepted, completed, pickedUp, ratings] = await Promise.all([
      Collection.countDocuments({ ngo: ngoId, status: 'accepted' }),
      Collection.countDocuments({ ngo: ngoId, status: 'completed' }),
      Collection.countDocuments({ ngo: ngoId, status: 'pickedUp' }),
      Rating.find({ ratee: ngoId }).sort({ createdAt: -1 }).limit(5).populate('rater', 'name role'),
    ]);

    // Food collected by this NGO
    const foodCollected = await Collection.aggregate([
      { $match: { ngo: req.user._id, status: 'completed' } },
      {
        $lookup: {
          from: 'foodlistings',
          localField: 'listing',
          foreignField: '_id',
          as: 'listing',
        },
      },
      { $unwind: '$listing' },
      { $match: { 'listing.unit': 'kg' } },
      { $group: { _id: null, total: { $sum: '$listing.quantity' } } },
    ]);

    // Active food listings this NGO can pick up
    const availableListings = await FoodListing.find({
      status: 'pending',
      expiryTime: { $gt: new Date() },
    })
      .populate('provider', 'name phone address rating')
      .sort({ expiryTime: 1 })
      .limit(10);

    // Recent activity
    const recentCollections = await Collection.find({ ngo: ngoId })
      .populate('listing', 'title quantity unit expiryTime status')
      .populate('provider', 'name email rating')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      stats: {
        activeCollections: accepted + pickedUp,
        completedCollections: completed,
        totalFoodCollectedKg: foodCollected[0]?.total || 0,
      },
      availableListings,
      recentCollections,
      recentRatings: ratings,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
