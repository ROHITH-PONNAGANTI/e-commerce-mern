const Order = require('../models/Order');
const Product = require('../models/Product');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ORDER_STATUSES } = require('../models/Order');

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const calcTotals = (itemsPrice) => {
  const shippingPrice = itemsPrice === 0 || itemsPrice >= env.freeShippingThreshold ? 0 : env.shippingFlat;
  const taxPrice = round2(itemsPrice * env.taxRate);
  return { itemsPrice: round2(itemsPrice), shippingPrice, taxPrice, total: round2(itemsPrice + shippingPrice + taxPrice) };
};

const restock = (items) =>
  Promise.all(items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } })));

// GET /api/config (public) - pricing rules so the UI can preview totals
exports.getConfig = (req, res) => {
  res.json({
    taxRate: env.taxRate,
    shippingFlat: env.shippingFlat,
    freeShippingThreshold: env.freeShippingThreshold,
    lowStockThreshold: env.lowStockThreshold,
  });
};

// POST /api/orders (customer) - validates stock and reserves it atomically per product
exports.createOrder = asyncHandler(async (req, res) => {
  const { items, shippingAddress, paymentMethod = 'COD' } = req.body;

  // Merge duplicate lines
  const wanted = new Map();
  items.forEach((i) => wanted.set(String(i.product), (wanted.get(String(i.product)) || 0) + Number(i.quantity)));

  const reserved = []; // { product, quantity } already deducted, for rollback
  const lines = [];
  try {
    for (const [productId, quantity] of wanted) {
      // Conditional atomic update: only succeeds when enough stock remains.
      const updated = await Product.findOneAndUpdate(
        { _id: productId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );
      if (!updated) {
        const current = await Product.findById(productId);
        if (!current) throw new ApiError(400, 'A product in your cart is no longer available.');
        throw new ApiError(
          400,
          current.stock === 0
            ? `"${current.name}" is out of stock.`
            : `Only ${current.stock} unit(s) of "${current.name}" left in stock.`
        );
      }
      reserved.push({ product: updated._id, quantity });
      lines.push({ product: updated._id, name: updated.name, image: updated.image, price: updated.price, quantity });
    }

    const totals = calcTotals(lines.reduce((sum, l) => sum + l.price * l.quantity, 0));
    const order = await Order.create({
      user: req.user._id,
      items: lines,
      shippingAddress,
      paymentMethod,
      ...totals,
    });
    res.status(201).json({ order });
  } catch (err) {
    await restock(reserved); // roll back any stock already reserved
    throw err;
  }
});

// GET /api/orders/my (customer)
exports.getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ orders });
});

// GET /api/orders/:id (owner or admin)
exports.getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw new ApiError(404, 'Order not found.');
  const ownerId = order.user._id ? String(order.user._id) : String(order.user);
  if (req.user.role !== 'admin' && ownerId !== String(req.user._id)) {
    throw new ApiError(403, 'You do not have access to this order.');
  }
  res.json({ order });
});

// PUT /api/orders/:id/cancel (owner) - only while Pending
exports.cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (String(order.user) !== String(req.user._id)) throw new ApiError(403, 'You do not have access to this order.');
  if (order.status !== 'Pending') throw new ApiError(400, 'Only pending orders can be cancelled.');
  order.status = 'Cancelled';
  order.cancelledAt = new Date();
  await order.save();
  await restock(order.items);
  res.json({ order });
});

// GET /api/orders (admin) - all customers' orders
exports.getAllOrders = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const filter = {};
  if (req.query.status && ORDER_STATUSES.includes(req.query.status)) filter.status = req.query.status;

  const [total, orders] = await Promise.all([
    Order.countDocuments(filter),
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('user', 'name email'),
  ]);
  res.json({ orders, page, total, pages: Math.max(Math.ceil(total / limit), 1) });
});

// PUT /api/orders/:id/status (admin)
exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (order.status === status) return res.json({ order: await order.populate('user', 'name email') });
  if (order.status === 'Cancelled') throw new ApiError(400, 'Cancelled orders cannot be changed.');
  if (order.status === 'Delivered') throw new ApiError(400, 'Delivered orders cannot be changed.');

  order.status = status;
  if (status === 'Delivered') order.deliveredAt = new Date();
  if (status === 'Cancelled') order.cancelledAt = new Date();
  await order.save();
  if (status === 'Cancelled') await restock(order.items);
  res.json({ order: await order.populate('user', 'name email') });
});
