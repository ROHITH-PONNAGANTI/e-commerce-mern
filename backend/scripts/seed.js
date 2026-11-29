/* Seeds the database with demo users, products and orders.
   WARNING: wipes the users, products and orders collections. */
const mongoose = require('mongoose');
const env = require('../config/env');
const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { buildProducts, generateImages } = require('./seedData');

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const buildOrder = (user, picks, status, daysAgo, address) => {
  const items = picks.map(([product, quantity]) => ({
    product: product._id,
    name: product.name,
    image: product.image,
    price: product.price,
    quantity,
  }));
  const itemsPrice = round2(items.reduce((s, i) => s + i.price * i.quantity, 0));
  const shippingPrice = itemsPrice >= env.freeShippingThreshold ? 0 : env.shippingFlat;
  const taxPrice = round2(itemsPrice * env.taxRate);
  const createdAt = new Date(Date.now() - daysAgo * 24 * 3600 * 1000);
  return {
    user: user._id,
    items,
    shippingAddress: address,
    paymentMethod: 'COD',
    itemsPrice,
    shippingPrice,
    taxPrice,
    total: round2(itemsPrice + shippingPrice + taxPrice),
    status,
    createdAt,
    updatedAt: createdAt,
    ...(status === 'Delivered' ? { deliveredAt: createdAt } : {}),
  };
};

(async () => {
  try {
    const imageCount = generateImages();
    console.log(`Generated ${imageCount} product images in uploads/seed`);

    await connectDB();
    await Promise.all([User.deleteMany({}), Product.deleteMany({}), Order.deleteMany({})]);

    const admin = await User.create({ name: 'Store Admin', email: 'admin@shop.com', password: 'Admin@123', role: 'admin' });
    const customer = await User.create({ name: 'Demo Customer', email: 'customer@shop.com', password: 'Customer@123', role: 'customer' });
    const jane = await User.create({ name: 'Jane Cooper', email: 'jane@shop.com', password: 'Jane@1234', role: 'customer' });

    const products = await Product.insertMany(
      buildProducts().map(({ emoji, _index, ...rest }) => rest)
    );
    const byName = (n) => products.find((p) => p.name.startsWith(n));

    const addr = (fullName, city, state) => ({
      fullName, phone: '+1 555 010 2030', address: '221 Market Street', city, state, postalCode: '94105', country: 'United States',
    });

    // Orders insert directly so historical dates are preserved; stock is adjusted to match.
    const orders = [
      buildOrder(customer, [[byName('Wireless'), 1], [byName('Hardcover'), 2]], 'Delivered', 12, addr('Demo Customer', 'San Francisco', 'CA')),
      buildOrder(customer, [[byName('Everyday'), 1]], 'Shipped', 3, addr('Demo Customer', 'San Francisco', 'CA')),
      buildOrder(jane, [[byName('Programmable'), 1], [byName('Ceramic'), 2]], 'Processing', 2, addr('Jane Cooper', 'Austin', 'TX')),
      buildOrder(jane, [[byName('Eco Yoga'), 2]], 'Pending', 0, addr('Jane Cooper', 'Austin', 'TX')),
      buildOrder(customer, [[byName('Polarized'), 1]], 'Cancelled', 6, addr('Demo Customer', 'San Francisco', 'CA')),
    ];
    await Order.collection.insertMany(orders);

    // Deduct stock for non-cancelled seeded orders
    for (const o of orders.filter((x) => x.status !== 'Cancelled')) {
      for (const i of o.items) await Product.updateOne({ _id: i.product }, { $inc: { stock: -i.quantity } });
    }

    console.log('\nSeed complete.');
    console.log(`  Users:    ${await User.countDocuments()}`);
    console.log(`  Products: ${await Product.countDocuments()}`);
    console.log(`  Orders:   ${await Order.countDocuments()}`);
    console.log('\nDemo accounts');
    console.log(`  Admin:    ${admin.email} / Admin@123`);
    console.log(`  Customer: ${customer.email} / Customer@123`);
    console.log(`  Customer: ${jane.email} / Jane@1234`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
