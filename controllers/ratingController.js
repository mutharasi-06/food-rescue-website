// controllers/ratingController.js
// Handles ratings between NGOs and food providers after completed collections
const Rating = require('../models/Rating');
const Collection = require('../models/Collection');
const User = require('../models/User');

// ────────────────────────────────────────────────────────────────────────────
// @route   POST /api/ratings
// @desc    Submit a rating for a completed collection
// @access  Private (NGO or Provider)
// ────────────────────────────────────────────────────────────────────────────
exports.submitRating = async (req, res) => {
  try {
    const { collectionId, score, comment } = req.body;

    if (!score || score < 1 || score > 5) {
      return res.status(400).json({ success: false, message: 'Score must be between 1 and 5.' });
    }

    const collection = await Collection.findById(collectionId).populate('listing');

    if (!collection) {
      return res.status(404).json({ success: false, message: 'Collection not found.' });
    }

    if (collection.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Can only rate completed collections.' });
    }

    // Determine who is rating whom
    const isNGO = req.user.id === collection.ngo.toString();
    const isProvider = req.user.id === collection.provider.toString();

    if (!isNGO && !isProvider) {
      return res.status(403).json({ success: false, message: 'Not authorized to rate this collection.' });
    }

    const rateeId = isNGO ? collection.provider : collection.ngo;

    // Check if already rated
    const existingRating = await Rating.findOne({ rater: req.user.id, listing: collection.listing._id });
    if (existingRating) {
      return res.status(400).json({ success: false, message: 'You have already rated this collection.' });
    }

    // Save rating
    const rating = await Rating.create({
      rater: req.user.id,
      ratee: rateeId,
      listing: collection.listing._id,
      collection: collectionId,
      score,
      comment,
    });

    // Update the ratee's average rating
    const allRatings = await Rating.find({ ratee: rateeId });
    const avgScore = allRatings.reduce((sum, r) => sum + r.score, 0) / allRatings.length;

    await User.findByIdAndUpdate(rateeId, {
      'rating.average': Math.round(avgScore * 10) / 10,
      'rating.count': allRatings.length,
    });

    res.status(201).json({ success: true, rating, message: 'Rating submitted successfully!' });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'You have already rated this collection.' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// ────────────────────────────────────────────────────────────────────────────
// @route   GET /api/ratings/user/:userId
// @desc    Get all ratings for a user
// @access  Private
// ────────────────────────────────────────────────────────────────────────────
exports.getUserRatings = async (req, res) => {
  try {
    const ratings = await Rating.find({ ratee: req.params.userId })
      .populate('rater', 'name role')
      .populate('listing', 'title')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: ratings.length, ratings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
