const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const Student = require('../models/Student');
const Supervisor = require('../models/Supervisor');
const Examiner = require('../models/Examiner');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Verifies JWT Bearer token and attaches user + role-specific profile IDs to req.
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.query && req.query.token) {
    // Allow token in query string strictly for authorized file downloads
    token = req.query.token;
  }

  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired authentication token.');
  }

  const user = await User.findById(decoded.id).populate('department', 'name code faculty');
  if (!user) {
    throw new ApiError(401, 'User account no longer exists.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact the administrator.');
  }

  req.user = user;

  // Attach role-specific profile references for scoped authorization
  if (user.role === 'student') {
    req.studentProfile = await Student.findOne({ user: user._id });
  } else if (user.role === 'supervisor') {
    req.supervisorProfile = await Supervisor.findOne({ user: user._id });
  } else if (user.role === 'examiner') {
    req.examinerProfile = await Examiner.findOne({ user: user._id });
  }

  next();
});

/**
 * Enforces Role-Based Access Control (RBAC).
 * @param  {...string} roles Allowed user roles
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access denied. Role '${req.user ? req.user.role : 'unknown'}' is not authorized for this action.`
        )
      );
    }
    next();
  };
};

module.exports = { protect, authorize };
