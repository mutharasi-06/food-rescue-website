// controllers/adminController.js
// Admin-only operations: NGO verification, listing moderation, user management
const User = require('../models/User');
const FoodListing = require('../models/FoodListing');
const Collection = require('../models/Collection');

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/admin/ngos/pending
// @desc    Get all NGOs awaiting approval
// @access  Private (Admin only)
// ────────────────────────────────────────────────────────────────────────────
exports.getPendingNGOs = async (req, res) => {
  try {
    const ngos = await User.find({ role: 'ngo', isApproved: false })
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: ngos.length, ngos });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/admin/ngos
// @desc    Get all NGOs (approved + pending)
// @access  Private (Admin only)
// ────────────────────────────────────────────────────────────────────────────
exports.getAllNGOs = async (req, res) => {
  try {
    const ngos = await User.find({ role: 'ngo' })
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: ngos.length, ngos });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   PUT /api/admin/ngos/:id/approve
// @desc    Approve an NGO account
// @access  Private (Admin only)
// ────────────────────────────────────────────────────────────────────────────
exports.approveNGO = async (req, res) => {
  try {
    const ngo = await User.findById(req.params.id);

    if (!ngo || ngo.role !== 'ngo') {
      return res.status(404).json({ success: false, message: 'NGO not found.' });
    }

    ngo.isApproved = true;
    ngo.rejectionReason = undefined;
    ngo.approvedAt = new Date();
    await ngo.save();

    res.json({
      success: true,
      message: `NGO "${ngo.name}" has been approved and can now access food listings.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   PUT /api/admin/ngos/:id/reject
// @desc    Reject an NGO application with a reason
// @access  Private (Admin only)
// ────────────────────────────────────────────────────────────────────────────
exports.rejectNGO = async (req, res) => {
  try {
    const { reason } = req.body;
    const ngo = await User.findById(req.params.id);

    if (!ngo || ngo.role !== 'ngo') {
      return res.status(404).json({ success: false, message: 'NGO not found.' });
    }

    ngo.isApproved = false;
    ngo.rejectionReason = reason || 'Application did not meet verification requirements.';
    await ngo.save();

    res.json({
      success: true,
      message: `NGO "${ngo.name}" has been rejected.`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/admin/providers
// @desc    Get all food providers
// @access  Private (Admin only)
// ────────────────────────────────────────────────────────────────────────────
exports.getAllProviders = async (req, res) => {
  try {
    const providers = await User.find({ role: 'provider' })
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: providers.length, providers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   DELETE /api/admin/listings/:id
// @desc    Admin removes a suspicious or unsafe food listing
// @access  Private (Admin only)
// ────────────────────────────────────────────────────────────────────────────
exports.adminRemoveListing = async (req, res) => {
  try {
    const listing = await FoodListing.findByIdAndUpdate(
      req.params.id,
      { status: 'removed' },
      { new: true }
    );

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found.' });
    }

    res.json({ success: true, message: 'Listing removed by admin.', listing });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/admin/stats
// @desc    Get platform-wide statistics
// @access  Private (Admin only)
// ────────────────────────────────────────────────────────────────────────────
exports.getStats = async (req, res) => {
  try {
    const [
      totalListings,
      activeListings,
      completedCollections,
      pendingNGOs,
      approvedNGOs,
      totalProviders,
      totalFoodSaved,
    ] = await Promise.all([
      FoodListing.countDocuments(),
      FoodListing.countDocuments({ status: 'pending', expiryTime: { $gt: new Date() } }),
      Collection.countDocuments({ status: 'completed' }),
      User.countDocuments({ role: 'ngo', isApproved: false }),
      User.countDocuments({ role: 'ngo', isApproved: true }),
      User.countDocuments({ role: 'provider' }),
      // Sum food saved from completed listings (in kg)
      FoodListing.aggregate([
        { $match: { status: 'completed', unit: 'kg' } },
        { $group: { _id: null, total: { $sum: '$quantity' } } },
      ]),
    ]);

    res.json({
      success: true,
      stats: {
        totalListings,
        activeListings,
        completedCollections,
        pendingNGOs,
        approvedNGOs,
        totalProviders,
        totalFoodSavedKg: totalFoodSaved[0]?.total || 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
