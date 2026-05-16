// routes/collections.js
const express = require('express');
const router = express.Router();
const {
  acceptListing,
  confirmPickup,
  completeCollection,
  getNGOCollections,
  getProviderCollections,
} = require('../controllers/collectionController');
const { protect } = require('../middleware/auth');
const { authorize, requireVerifiedNGO } = require('../middleware/roleCheck');
const upload = require('../middleware/upload');

// NGO routes
router.post('/accept/:listingId', protect, authorize('ngo'), requireVerifiedNGO, acceptListing);
router.put('/:id/pickup', protect, authorize('ngo'), upload.single('photoProof'), confirmPickup);
router.get('/ngo', protect, authorize('ngo'), getNGOCollections);

// Provider routes
router.get('/provider', protect, authorize('provider'), getProviderCollections);

// Shared
router.put('/:id/complete', protect, authorize('ngo', 'provider'), completeCollection);

module.exports = router;
