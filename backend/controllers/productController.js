const mongoose = require('mongoose');
const Product = require('../models/Product');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { removeLocalImage } = require('../utils/files');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FIELDS = ['name', 'description', 'price', 'category', 'brand', 'image', 'stock', 'featured'];
const pick = (obj) => FIELDS.reduce((acc, k) => (obj[k] !== undefined ? { ...acc, [k]: obj[k] } : acc), {});

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  name: { name: 1 },
  stock_asc: { stock: 1 },
};

// GET /api/products  (public) - search, filters, sorting, pagination
exports.getProducts = asyncHandler(async (req, res) => {
  const q = req.query;
  const filter = {};

  if (q.search && String(q.search).trim()) {
    const rx = new RegExp(escapeRegex(String(q.search).trim()), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { brand: rx }, { category: rx }];
  }
  if (q.category && q.category !== 'all') filter.category = String(q.category);
  if (q.minPrice !== undefined && q.minPrice !== '' || q.maxPrice !== undefined && q.maxPrice !== '') {
    filter.price = {};
    if (q.minPrice !== undefined && q.minPrice !== '' && !Number.isNaN(Number(q.minPrice))) filter.price.$gte = Number(q.minPrice);
    if (q.maxPrice !== undefined && q.maxPrice !== '' && !Number.isNaN(Number(q.maxPrice))) filter.price.$lte = Number(q.maxPrice);
    if (!Object.keys(filter.price).length) delete filter.price;
  }
  if (q.featured === 'true') filter.featured = true;
  if (q.stock === 'in') filter.stock = { $gt: 0 };
  if (q.stock === 'low') filter.stock = { $gt: 0, $lte: env.lowStockThreshold };
  if (q.stock === 'out') filter.stock = 0;
  if (q.ids) {
    filter._id = { $in: String(q.ids).split(',').filter((id) => mongoose.isValidObjectId(id)) };
  }

  const page = Math.max(parseInt(q.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || 12, 1), 100);
  const sort = SORTS[q.sort] || SORTS.newest;

  const [total, products] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
  ]);

  res.json({ products, page, limit, total, pages: Math.max(Math.ceil(total / limit), 1) });
});

// GET /api/products/categories  (public)
exports.getCategories = asyncHandler(async (req, res) => {
  const categories = await Product.distinct('category');
  res.json({ categories: categories.sort((a, b) => a.localeCompare(b)) });
});

// GET /api/products/:id  (public)
exports.getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');
  res.json({ product });
});

// POST /api/products  (admin)
exports.createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(pick(req.body));
  res.status(201).json({ product });
});

// PUT /api/products/:id  (admin)
exports.updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');
  const oldImage = product.image;
  product.set(pick(req.body));
  await product.save();
  if (oldImage && oldImage !== product.image) removeLocalImage(oldImage);
  res.json({ product });
});

// PATCH /api/products/:id/stock  (admin) - inventory management
exports.updateStock = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { stock: Number(req.body.stock) },
    { new: true, runValidators: true }
  );
  if (!product) throw new ApiError(404, 'Product not found.');
  res.json({ product });
});

// DELETE /api/products/:id  (admin)
exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');
  removeLocalImage(product.image);
  res.json({ message: 'Product deleted.', id: product._id });
});

// POST /api/products/upload  (admin) - returns the public URL of the stored image
exports.uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please choose an image file to upload.');
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});
