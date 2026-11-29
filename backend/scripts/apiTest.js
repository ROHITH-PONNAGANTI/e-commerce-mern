/* End-to-end API smoke test. Requires the backend running and the database seeded.
   Usage:  npm run test:api            (BASE defaults to http://127.0.0.1:5000/api)
           set BASE=http://127.0.0.1:5001/api && npm run test:api                    */
const BASE = process.env.BASE || 'http://127.0.0.1:5000/api';
let passed = 0;
let failed = 0;

const call = async (method, url, { token, body } = {}) => {
  const res = await fetch(BASE + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* no body */ }
  return { status: res.status, data };
};

const check = (name, condition, extra = '') => {
  if (condition) { passed += 1; console.log(`  PASS  ${name}`); }
  else { failed += 1; console.log(`  FAIL  ${name} ${extra}`); }
};

const address = {
  fullName: 'API Tester', phone: '+1 555 000 1111', address: '1 Test Road', city: 'Testville', state: 'TS', postalCode: '12345', country: 'United States',
};

(async () => {
  console.log(`Testing ${BASE}\n`);
  try {
    let r = await call('GET', '/health');
    check('GET /health returns ok + database connected', r.status === 200 && r.data.database === 'connected', JSON.stringify(r.data));

    r = await call('GET', '/config');
    check('GET /config returns pricing rules', r.status === 200 && typeof r.data.taxRate === 'number');

    // ---- Auth
    const email = `tester_${Date.now()}@example.com`;
    r = await call('POST', '/auth/register', { body: { name: 'API Tester', email, password: 'abc' } });
    check('Register rejects weak password (400)', r.status === 400, JSON.stringify(r.data));
    r = await call('POST', '/auth/register', { body: { name: 'API Tester', email, password: 'Secret123' } });
    check('Register succeeds (201) with token and customer role', r.status === 201 && r.data.token && r.data.user.role === 'customer' && !r.data.user.password, JSON.stringify(r.data));
    r = await call('POST', '/auth/register', { body: { name: 'API Tester', email, password: 'Secret123' } });
    check('Register duplicate email rejected (409)', r.status === 409);
    r = await call('POST', '/auth/login', { body: { email, password: 'wrong' } });
    check('Login with wrong password rejected (401)', r.status === 401);
    r = await call('POST', '/auth/login', { body: { email, password: 'Secret123' } });
    check('Login succeeds (200)', r.status === 200 && !!r.data.token);
    const token = r.data.token;
    r = await call('GET', '/auth/me', { token });
    check('GET /auth/me returns the user', r.status === 200 && r.data.user.email === email);
    r = await call('GET', '/auth/me');
    check('GET /auth/me without token rejected (401)', r.status === 401);

    // ---- Products
    r = await call('GET', '/products?limit=50');
    check('GET /products lists products', r.status === 200 && r.data.products.length > 0, JSON.stringify(r.data).slice(0, 120));
    const products = r.data.products;
    r = await call('GET', '/products/categories');
    check('GET /products/categories', r.status === 200 && r.data.categories.length > 0);
    r = await call('GET', '/products?search=headphones');
    check('Search by keyword works', r.status === 200 && r.data.products.length >= 1);
    r = await call('GET', `/products?category=${encodeURIComponent('Sports')}`);
    check('Category filter works', r.status === 200 && r.data.products.every((p) => p.category === 'Sports'));
    r = await call('GET', '/products?sort=price_asc&limit=5');
    check('Price sorting works', r.status === 200 && r.data.products.every((p, i, a) => i === 0 || a[i - 1].price <= p.price));
    r = await call('GET', '/products/not-an-id');
    check('Invalid product id rejected (400)', r.status === 400);
    r = await call('GET', '/products/64b64b64b64b64b64b64b64b');
    check('Unknown product id returns 404', r.status === 404);

    // ---- Authorization
    r = await call('POST', '/products', { token, body: { name: 'x' } });
    check('Customer cannot create product (403)', r.status === 403);
    r = await call('GET', '/admin/stats', { token });
    check('Customer cannot read admin stats (403)', r.status === 403);
    r = await call('GET', '/orders', { token });
    check('Customer cannot list all orders (403)', r.status === 403);

    // ---- Orders + stock validation
    const buyable = products.find((p) => p.stock >= 3);
    const stockBefore = buyable.stock;
    r = await call('POST', '/orders', { token, body: { items: [{ product: buyable._id, quantity: stockBefore + 50 }], shippingAddress: address } });
    check('Ordering more than stock rejected (400)', r.status === 400 && /stock/i.test(r.data.message), JSON.stringify(r.data));
    r = await call('GET', `/products/${buyable._id}`);
    check('Failed order does not change stock', r.data.product.stock === stockBefore);
    const soldOut = products.find((p) => p.stock === 0);
    if (soldOut) {
      r = await call('POST', '/orders', { token, body: { items: [{ product: soldOut._id, quantity: 1 }], shippingAddress: address } });
      check('Ordering an out-of-stock product rejected (400)', r.status === 400);
    }
    r = await call('POST', '/orders', { token, body: { items: [], shippingAddress: address } });
    check('Empty cart rejected (400)', r.status === 400);
    r = await call('POST', '/orders', { token, body: { items: [{ product: buyable._id, quantity: 2 }], shippingAddress: { ...address, city: '' } } });
    check('Missing address field rejected (400)', r.status === 400);
    r = await call('POST', '/orders', { token, body: { items: [{ product: buyable._id, quantity: 2 }], shippingAddress: address } });
    const expectedItems = Math.round(buyable.price * 2 * 100) / 100;
    check('Order placed (201) with server-calculated totals', r.status === 201 && r.data.order.itemsPrice === expectedItems && r.data.order.status === 'Pending', JSON.stringify(r.data));
    const orderId = r.data.order._id;
    r = await call('GET', `/products/${buyable._id}`);
    check('Stock decremented after order', r.data.product.stock === stockBefore - 2, `stock=${r.data.product.stock}`);
    r = await call('GET', '/orders/my', { token });
    check('Order history lists the order', r.status === 200 && r.data.orders.some((o) => o._id === orderId));
    r = await call('GET', `/orders/${orderId}`, { token });
    check('Order details returned', r.status === 200 && r.data.order.items.length === 1);
    r = await call('PUT', `/orders/${orderId}/cancel`, { token });
    check('Customer can cancel a pending order', r.status === 200 && r.data.order.status === 'Cancelled');
    r = await call('GET', `/products/${buyable._id}`);
    check('Stock restored after cancellation', r.data.product.stock === stockBefore, `stock=${r.data.product.stock}`);

    // ---- Admin
    r = await call('POST', '/auth/login', { body: { email: 'admin@shop.com', password: 'Admin@123' } });
    check('Admin login succeeds with admin role', r.status === 200 && r.data.user.role === 'admin');
    const admin = r.data.token;

    r = await call('GET', '/admin/stats', { token: admin });
    check('Admin stats returned', r.status === 200 && typeof r.data.revenue === 'number' && r.data.salesLast7Days.length === 7);
    r = await call('POST', '/products', { token: admin, body: { name: 'Test Gadget', description: 'Created by the API test', price: 19.5, category: 'Electronics', stock: 7 } });
    check('Admin creates product (201)', r.status === 201 && r.data.product.name === 'Test Gadget', JSON.stringify(r.data));
    const pid = r.data.product._id;
    r = await call('POST', '/products', { token: admin, body: { name: 'Bad', description: 'd', price: -5, category: 'X', stock: 1 } });
    check('Negative price rejected (400)', r.status === 400);
    r = await call('PUT', `/products/${pid}`, { token: admin, body: { price: 25, name: 'Test Gadget v2' } });
    check('Admin updates product', r.status === 200 && r.data.product.price === 25 && r.data.product.name === 'Test Gadget v2');
    r = await call('PATCH', `/products/${pid}/stock`, { token: admin, body: { stock: 4 } });
    check('Admin updates inventory', r.status === 200 && r.data.product.stock === 4);
    r = await call('PATCH', `/products/${pid}/stock`, { token: admin, body: { stock: -1 } });
    check('Negative stock rejected (400)', r.status === 400);

    r = await call('POST', '/orders', { token, body: { items: [{ product: pid, quantity: 1 }], shippingAddress: address } });
    check('Customer orders the new product', r.status === 201);
    const oid = r.data.order._id;
    r = await call('GET', '/orders?limit=100', { token: admin });
    check('Admin lists all customers\' orders', r.status === 200 && r.data.orders.some((o) => o._id === oid));
    r = await call('PUT', `/orders/${oid}/status`, { token: admin, body: { status: 'Banana' } });
    check('Invalid order status rejected (400)', r.status === 400);
    r = await call('PUT', `/orders/${oid}/status`, { token: admin, body: { status: 'Shipped' } });
    check('Admin updates order status', r.status === 200 && r.data.order.status === 'Shipped');
    r = await call('PUT', `/orders/${oid}/cancel`, { token });
    check('Customer cannot cancel a shipped order (400)', r.status === 400);
    r = await call('PUT', `/orders/${oid}/status`, { token: admin, body: { status: 'Cancelled' } });
    check('Admin cancels order and stock is restored', r.status === 200);
    r = await call('GET', `/products/${pid}`);
    check('Stock back to 4 after admin cancel', r.data.product.stock === 4, `stock=${r.data.product.stock}`);
    r = await call('PUT', `/orders/${oid}/status`, { token: admin, body: { status: 'Pending' } });
    check('Cancelled order cannot be reopened (400)', r.status === 400);

    r = await call('DELETE', `/products/${pid}`, { token: admin });
    check('Admin deletes product', r.status === 200);
    r = await call('GET', `/products/${pid}`);
    check('Deleted product returns 404', r.status === 404);
    r = await call('GET', '/does-not-exist');
    check('Unknown route returns JSON 404', r.status === 404 && !!r.data.message);
  } catch (err) {
    failed += 1;
    console.log(`\nTest run crashed: ${err.message}\nIs the backend running at ${BASE}?`);
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
