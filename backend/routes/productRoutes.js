const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/productController');

const idRule = param('id').isMongoId().withMessage('Invalid product id.');

const productRules = (partial = false) => {
  const opt = (chain) => (partial ? chain.optional() : chain);
  return [
    opt(body('name').trim().notEmpty().withMessage('Product name is required.').isLength({ max: 120 }).withMessage('Name is too long.')),
    opt(body('description').trim().notEmpty().withMessage('Description is required.').isLength({ max: 2000 }).withMessage('Description is too long.')),
    opt(body('price').isFloat({ min: 0 }).withMessage('Price must be a number of 0 or more.').toFloat()),
    opt(body('category').trim().notEmpty().withMessage('Category is required.')),
    opt(body('stock').isInt({ min: 0 }).withMessage('Stock must be a whole number of 0 or more.').toInt()),
    body('brand').optional({ nullable: true }).trim(),
    body('image').optional({ nullable: true }).trim(),
    body('featured').optional().isBoolean().withMessage('Featured must be true or false.').toBoolean(),
  ];
};

router.get('/', ctrl.getProducts);
router.get('/categories', ctrl.getCategories);
router.post('/upload', protect, authorize('admin'), upload.single('image'), ctrl.uploadImage);
router.get('/:id', idRule, validate, ctrl.getProduct);

router.post('/', protect, authorize('admin'), productRules(false), validate, ctrl.createProduct);
router.put('/:id', protect, authorize('admin'), idRule, productRules(true), validate, ctrl.updateProduct);
router.patch(
  '/:id/stock',
  protect,
  authorize('admin'),
  idRule,
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a whole number of 0 or more.').toInt(),
  validate,
  ctrl.updateStock
);
router.delete('/:id', protect, authorize('admin'), idRule, validate, ctrl.deleteProduct);

module.exports = router;
