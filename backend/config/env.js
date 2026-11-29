const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: num(process.env.PORT, 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mern_ecommerce',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  taxRate: num(process.env.TAX_RATE, 0.08),
  shippingFlat: num(process.env.SHIPPING_FLAT, 10),
  freeShippingThreshold: num(process.env.FREE_SHIPPING_THRESHOLD, 100),
  lowStockThreshold: num(process.env.LOW_STOCK_THRESHOLD, 5),
};
