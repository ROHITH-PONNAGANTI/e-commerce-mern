const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/orderController');
const { ORDER_STATUSES } = require('../models/Order');

const idRule = param('id').isMongoId().withMessage('Invalid order id.');
const required = (field, label) => body(`shippingAddress.${field}`).trim().notEmpty().withMessage(`${label} is required.`);

router.use(protect);

router.post(
  '/',
  [
    body('items').isArray({ min: 1 }).withMessage('Your cart is empty.'),
    body('items.*.product').isMongoId().withMessage('Invalid product in cart.'),
    body('items.*.quantity').isInt({ min: 1, max: 100 }).withMessage('Quantity must be between 1 and 100.').toInt(),
    required('fullName', 'Full name'),
    required('phone', 'Phone number'),
    required('address', 'Address'),
    required('city', 'City'),
    required('state', 'State'),
    required('postalCode', 'Postal code'),
    required('country', 'Country'),
    body('shippingAddress.phone').matches(/^[0-9+\-()\s]{7,20}$/).withMessage('Please enter a valid phone number.'),
    body('paymentMethod').optional().isIn(['COD']).withMessage('Unsupported payment method.'),
  ],
  validate,
  ctrl.createOrder
);

router.get('/my', ctrl.getMyOrders);
router.get('/', authorize('admin'), ctrl.getAllOrders);
router.get('/:id', idRule, validate, ctrl.getOrder);
router.put('/:id/cancel', idRule, validate, ctrl.cancelMyOrder);
router.put(
  '/:id/status',
  authorize('admin'),
  idRule,
  body('status').isIn(ORDER_STATUSES).withMessage(`Status must be one of: ${ORDER_STATUSES.join(', ')}.`),
  validate,
  ctrl.updateOrderStatus
);

module.exports = router;
