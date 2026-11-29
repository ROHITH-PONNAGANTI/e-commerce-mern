const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { ORDER_STATUSES } = require('../models/Order');

// GET /api/admin/stats (admin) - dashboard statistics
exports.getStats = asyncHandler(async (req, res) => {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - 6);

  const [totalProducts, totalCustomers, totalOrders, revenueAgg, statusAgg, outOfStock, lowStock, recentOrders, dailyAgg] =
    await Promise.all([
      Product.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      Order.countDocuments(),
      Order.aggregate([{ $match: { status: { $ne: 'Cancelled' } } }, { $group: { _id: null, revenue: { $sum: '$total' } } }]),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Product.countDocuments({ stock: 0 }),
      Product.find({ stock: { $lte: env.lowStockThreshold } }).sort({ stock: 1 }).limit(8),
      Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name email'),
      Order.aggregate([
        { $match: { createdAt: { $gte: start }, status: { $ne: 'Cancelled' } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
      ]),
    ]);

  const ordersByStatus = ORDER_STATUSES.reduce((acc, s) => ({ ...acc, [s]: 0 }), {});
  statusAgg.forEach((r) => { ordersByStatus[r._id] = r.count; });

  const byDay = new Map(dailyAgg.map((r) => [r._id, r]));
  const salesLast7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    const row = byDay.get(key);
    return { date: key, revenue: row ? Math.round(row.revenue * 100) / 100 : 0, orders: row ? row.orders : 0 };
  });

  res.json({
    totalProducts,
    totalCustomers,
    totalOrders,
    revenue: revenueAgg[0] ? Math.round(revenueAgg[0].revenue * 100) / 100 : 0,
    outOfStock,
    lowStockThreshold: env.lowStockThreshold,
    ordersByStatus,
    lowStock,
    recentOrders,
    salesLast7Days,
  });
});
