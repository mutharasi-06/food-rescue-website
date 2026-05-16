// middleware/roleCheck.js
// Restricts route access based on user role

/**
 * authorize(...roles) — factory that returns a middleware
 * Usage: router.get('/admin-only', protect, authorize('admin'), handler)
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role '${req.user.role}' is not permitted.`,
      });
    }
    next();
  };
};

/**
 * requireVerifiedNGO — ensures NGO is approved by admin before accessing food listings
 */
const requireVerifiedNGO = (req, res, next) => {
  if (req.user.role === 'ngo' && !req.user.isApproved) {
    return res.status(403).json({
      success: false,
      message: 'Your NGO account is pending admin verification. Please wait for approval.',
    });
  }
  next();
};

module.exports = { authorize, requireVerifiedNGO };
