// routes/auth.js
const express = require('express');
const router = express.Router();
const { register, login, getMe, createAdmin } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public routes
router.post('/register', upload.fields([
  { name: 'ngoCertificate', maxCount: 1 },
  { name: 'idProof', maxCount: 1 },
]), register);

router.post('/login', login);

// Create first admin (remove in production after use)
router.post('/create-admin', createAdmin);

// Protected routes
router.get('/me', protect, getMe);

module.exports = router;
