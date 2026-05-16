// routes/admin.js
const express = require('express');
const router = express.Router();
const {
  getPendingNGOs,
  getAllNGOs,
  approveNGO,
  rejectNGO,
  getAllProviders,
  adminRemoveListing,
  getStats,
} = require('../controllers/adminController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

// All admin routes require admin role
router.use(protect, authorize('admin'));

router.get('/stats', getStats);
router.get('/ngos/pending', getPendingNGOs);
router.get('/ngos', getAllNGOs);
router.put('/ngos/:id/approve', approveNGO);
router.put('/ngos/:id/reject', rejectNGO);
router.get('/providers', getAllProviders);
router.delete('/listings/:id', adminRemoveListing);

module.exports = router;
