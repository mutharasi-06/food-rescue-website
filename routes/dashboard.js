// routes/dashboard.js
const express = require('express');
const router = express.Router();
const { providerDashboard, ngoDashboard } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.get('/provider', protect, authorize('provider'), providerDashboard);
router.get('/ngo', protect, authorize('ngo'), ngoDashboard);

module.exports = router;
