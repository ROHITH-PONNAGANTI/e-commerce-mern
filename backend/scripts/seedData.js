const fs = require('fs');
const path = require('path');

const seedImageDir = path.join(__dirname, '..', 'uploads', 'seed');

const CATEGORY_COLORS = {
  Electronics: ['#4f46e5', '#06b6d4'],
  Fashion: ['#db2777', '#f59e0b'],
  'Home & Kitchen': ['#059669', '#84cc16'],
  Sports: ['#ea580c', '#facc15'],
  'Books & Stationery': ['#7c3aed', '#ec4899'],
};

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// name, emoji, category, brand, price, stock, featured, description
const RAW = [
  ['Wireless Noise-Cancelling Headphones', '🎧', 'Electronics', 'SonicWave', 89.99, 40, true, 'Over-ear Bluetooth headphones with active noise cancellation, 30-hour battery life and a plush memory-foam fit for all-day comfort.'],
  ['Smart Fitness Watch', '⌚', 'Electronics', 'PulseFit', 149.99, 25, true, 'Track heart rate, sleep and workouts with a bright AMOLED display, GPS and 7-day battery life. Water resistant to 50 m.'],
  ['Portable Bluetooth Speaker', '🔊', 'Electronics', 'SonicWave', 59.99, 60, false, 'Rich 360° sound in a pocket-friendly, splash-proof body with 12 hours of playtime and built-in microphone.'],
  ['Mechanical Keyboard', '⌨️', 'Electronics', 'KeyCraft', 79.99, 18, true, 'Compact hot-swappable mechanical keyboard with tactile switches, white backlight and a durable aluminium frame.'],
  ['Everyday Commuter Backpack', '🎒', 'Fashion', 'UrbanPack', 49.99, 55, true, 'Water-resistant 24 L backpack with padded laptop sleeve, hidden anti-theft pocket and breathable back panel.'],
  ['Polarized Aviator Sunglasses', '🕶️', 'Fashion', 'Solstice', 39.99, 80, false, 'Lightweight metal-frame aviators with polarized UV400 lenses that cut glare for driving, travel and beach days.'],
  ['Leather Low-Top Sneakers', '👟', 'Fashion', 'StrideCo', 94.99, 30, true, 'Minimal full-grain leather sneakers with cushioned insoles and durable rubber outsoles. Goes with everything.'],
  ['Classic Denim Jacket', '🧥', 'Fashion', 'Indigo&Co', 79.0, 3, false, 'A timeless mid-wash denim jacket in heavyweight cotton with a comfortable regular fit and metal button closure.'],
  ['Programmable Coffee Maker', '☕', 'Home & Kitchen', 'BrewMaster', 69.99, 22, true, '12-cup drip coffee maker with programmable timer, reusable filter and a thermal carafe that keeps coffee hot for hours.'],
  ['Ceramic Plant Pot Set', '🪴', 'Home & Kitchen', 'GreenNest', 24.99, 70, false, 'Set of three matte ceramic planters with drainage holes and bamboo trays. Perfect for succulents and herbs.'],
  ['Adjustable LED Desk Lamp', '💡', 'Home & Kitchen', 'LumiHome', 34.5, 45, false, 'Eye-friendly LED lamp with five brightness levels, three colour temperatures and a USB charging port.'],
  ['Non-Stick Cookware Set', '🍳', 'Home & Kitchen', 'ChefLine', 129.0, 12, true, 'Ten-piece non-stick cookware set with stay-cool handles, tempered glass lids and induction-ready bases.'],
  ['Eco Yoga Mat', '🧘', 'Sports', 'ZenFlex', 29.99, 65, false, 'Extra-thick 6 mm non-slip yoga mat made from natural rubber, with alignment lines and a carrying strap.'],
  ['Match Quality Football', '⚽', 'Sports', 'GoalPro', 22.99, 0, false, 'Size 5 machine-stitched football with a butyl bladder for superb air retention and a durable, weather-ready cover.'],
  ['Ventilated Cycling Helmet', '🚴', 'Sports', 'RideSafe', 54.99, 15, false, 'Lightweight in-mould helmet with 18 vents, adjustable fit dial and removable visor for road and trail rides.'],
  ['Hardcover Notebook Set', '📓', 'Books & Stationery', 'PaperLeaf', 14.99, 120, false, 'Pack of three dotted hardcover notebooks with 120 gsm paper, ribbon bookmark and inner pocket.'],
  ['Bestselling Fiction Bundle', '📚', 'Books & Stationery', 'Page & Co', 32.0, 35, true, 'A curated bundle of three award-winning contemporary novels, perfect for weekend reading or gifting.'],
];

const svgFor = (emoji, [c1, c2], seed) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
    <radialGradient id="r" cx="0.5" cy="0.45" r="0.5"><stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="600" height="600" fill="url(#g)"/>
  <circle cx="${90 + (seed % 5) * 20}" cy="110" r="150" fill="#fff" fill-opacity="0.08"/>
  <circle cx="520" cy="${480 - (seed % 4) * 15}" r="190" fill="#000" fill-opacity="0.07"/>
  <circle cx="300" cy="280" r="215" fill="url(#r)"/>
  <ellipse cx="300" cy="470" rx="130" ry="18" fill="#000" fill-opacity="0.18"/>
  <text x="300" y="350" font-size="230" text-anchor="middle" font-family="'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif">${emoji}</text>
</svg>
`;

const buildProducts = () =>
  RAW.map(([name, emoji, category, brand, price, stock, featured, description], i) => ({
    name,
    emoji,
    category,
    brand,
    price,
    stock,
    featured,
    description,
    image: `/uploads/seed/${slugify(name)}.svg`,
    _index: i,
  }));

// Writes one gradient SVG illustration per seed product (works offline).
const generateImages = () => {
  fs.mkdirSync(seedImageDir, { recursive: true });
  buildProducts().forEach((p) => {
    const file = path.join(seedImageDir, `${slugify(p.name)}.svg`);
    fs.writeFileSync(file, svgFor(p.emoji, CATEGORY_COLORS[p.category], p._index), 'utf8');
  });
  return buildProducts().length;
};

module.exports = { buildProducts, generateImages };
