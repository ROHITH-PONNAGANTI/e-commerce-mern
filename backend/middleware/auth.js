const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Verifies the Bearer token and attaches the user to req.user.
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw new ApiError(401, 'Not authenticated. Please log in.');
  const token = header.split(' ')[1];
  const decoded = jwt.verify(token, env.jwtSecret); // JWT errors are normalised in the error middleware
  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'The account for this token no longer exists.');
  req.user = user;
  next();
});

// Role-based authorization.
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action.'));
  }
  next();
};

module.exports = { protect, authorize };
