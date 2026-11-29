const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { register, login, me } = require('../controllers/authController');

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters.'),
    body('email').trim().isEmail().withMessage('Please provide a valid email.').normalizeEmail({ gmail_remove_dots: false }),
    body('password')
      .isLength({ min: 6, max: 72 }).withMessage('Password must be 6-72 characters.')
      .matches(/[A-Za-z]/).withMessage('Password must contain a letter.')
      .matches(/\d/).withMessage('Password must contain a number.'),
  ],
  validate,
  register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please provide a valid email.').normalizeEmail({ gmail_remove_dots: false }),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validate,
  login
);

router.get('/me', protect, me);

module.exports = router;
