const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const sendAuth = (res, user, status = 200) =>
  res.status(status).json({ token: generateToken(user._id), user: user.toJSON() });

// POST /api/auth/register  (public) - always creates a "customer"
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const exists = await User.findOne({ email: String(email).toLowerCase() });
  if (exists) throw new ApiError(409, 'An account with this email already exists.');
  const user = await User.create({ name, email, password, role: 'customer' });
  sendAuth(res, user, 201);
});

// POST /api/auth/login  (public)
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  sendAuth(res, user);
});

// GET /api/auth/me  (private)
exports.me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});
