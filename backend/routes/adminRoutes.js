const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const { getStats } = require('../controllers/adminController');

router.get('/stats', protect, authorize('admin'), getStats);

module.exports = router;
