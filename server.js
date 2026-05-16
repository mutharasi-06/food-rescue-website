// server.js
// Main entry point for the Food Rescue Network API server
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
const connectDB = require('./config/db');
const FoodListing = require('./models/FoodListing');

// ── Connect to MongoDB ────────────────────────────────────────────────────────
connectDB();

const app = express();

// ── Middlewares ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve frontend static files
app.use(express.static(path.join(__dirname, 'public')));

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/auth', require('./routes/auth'));
app.use('/api/listings', require('./routes/listings'));
app.use('/api/collections', require('./routes/collections'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/ratings', require('./routes/ratings'));
app.use('/api/dashboard', require('./routes/dashboard'));

// ── Scheduled Job: Auto-expire food listings ──────────────────────────────────
// Runs every minute to mark expired listings
cron.schedule('* * * * *', async () => {
  try {
    const result = await FoodListing.updateMany(
      {
        status: 'pending',
        expiryTime: { $lte: new Date() },
      },
      { $set: { status: 'expired' } }
    );

    if (result.modifiedCount > 0) {
      console.log(`🕐 Auto-expired ${result.modifiedCount} food listing(s).`);
    }
  } catch (error) {
    console.error('Error in auto-expiry cron job:', error.message);
  }
});

// ── Catch-all: Serve frontend for any non-API routes ─────────────────────────
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  }
});

// ── Error handling middleware ─────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.stack);
  res.status(500).json({ success: false, message: err.message || 'Internal server error.' });
});

// ── Start Server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`
🚀 Food Rescue Network Server Running
   Mode    : ${process.env.NODE_ENV || 'development'}
   Port    : ${PORT}
   API     : http://localhost:${PORT}/api
   Frontend: http://localhost:${PORT}
  `);
});
