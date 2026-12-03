const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test_jwt_secret_for_e2e_suite';
process.env.NODE_ENV = 'test';

const app = require('../src/app');
const connectDB = require('../src/config/database');
const { seedProducts } = require('../src/utils/seedProducts');
const Product = require('../src/models/Product');
const Order = require('../src/models/Order');

let mongoServer;
let server;
let baseUrl;

async function request(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, options);
  const setCookie = res.headers.get('set-cookie');
  let body = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    body = await res.json();
  } else {
    body = await res.text();
  }
  return { status: res.status, body, setCookie, headers: res.headers };
}

function extractTokenCookie(setCookieHeader) {
  if (!setCookieHeader) return '';
  const match = setCookieHeader.match(/token=[^;]+/);
  return match ? match[0] : '';
}

async function runTests() {
  const results = [];
  const test = async (name, fn) => {
    try {
      await fn();
      console.log(`  [PASS] ${name}`);
      results.push({ name, passed: true });
    } catch (err) {
      console.error(`  [FAIL] ${name}: ${err.message}`);
      results.push({ name, passed: false, error: err.message });
    }
  };

  console.log('\nStarting CodeAlpha_EcommerceStore E2E Test Suite...\n');

  mongoServer = await MongoMemoryServer.create();
  await connectDB(mongoServer.getUri());
  await seedProducts();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;

  let authCookie = '';
  let seededProducts = [];

  await test('Health endpoint responds 200 OK', async () => {
    const res = await request('/api/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.status, 'ok');
  });

  await test('All 8 frontend HTML pages load with 200 OK', async () => {
    const pages = [
      '/index.html',
      '/products.html',
      '/product-details.html',
      '/cart.html',
      '/checkout.html',
      '/orders.html',
      '/login.html',
      '/register.html',
    ];
    for (const page of pages) {
      const res = await request(page);
      assert.strictEqual(res.status, 200, `Expected 200 for ${page}`);
      assert.ok(res.body.includes('WINTERWEAR'), `Expected WINTERWEAR title in ${page}`);
    }
  });

  await test('Products load 42 winter items with color variants from MongoDB API', async () => {
    const res = await request('/api/products');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(res.body.products.length >= 40, `Expected >= 40 products, got ${res.body.products.length}`);
    assert.ok(Array.isArray(res.body.products[0].variants) && res.body.products[0].variants.length >= 2);
    seededProducts = res.body.products;
  });

  await test('Product details endpoint returns product and related products', async () => {
    const target = seededProducts[0];
    const res = await request(`/api/products/${target._id}`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.product._id, target._id);
    assert.ok(Array.isArray(res.body.relatedProducts));
  });

  await test('Product search, category/gender/size/discount filters, and price sorting work', async () => {
    const searchRes = await request('/api/products/search?q=Hoodie');
    assert.strictEqual(searchRes.status, 200);
    assert.ok(searchRes.body.products.some((p) => p.name.includes('Hoodie')));

    const catRes = await request('/api/products?category=Puffer%20Jackets&gender=Men&size=L');
    assert.strictEqual(catRes.status, 200);
    assert.ok(catRes.body.products.length >= 1);
    assert.ok(catRes.body.products.every((p) => p.category === 'Puffer Jackets' && p.gender === 'Men'));

    const discRes = await request('/api/products?discounted=true');
    assert.strictEqual(discRes.status, 200);
    assert.ok(discRes.body.products.every((p) => p.discountPrice > 0));

    const sortRes = await request('/api/products?sort=price_asc');
    assert.strictEqual(sortRes.status, 200);
    for (let i = 1; i < sortRes.body.products.length; i += 1) {
      assert.ok(sortRes.body.products[i].basePrice >= sortRes.body.products[i - 1].basePrice);
    }
  });

  await test('Newsletter subscription saves subscriber in MongoDB', async () => {
    const res = await request('/api/newsletter/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'winterfan@example.com' }),
    });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.success, true);
  });

  await test('User registration succeeds, hashes password, and sets HTTP-only cookie', async () => {
    const res = await request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test User',
        email: 'testuser@example.com',
        password: 'password123',
      }),
    });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.user.email, 'testuser@example.com');
    assert.strictEqual(res.body.user.password, undefined);
    assert.ok(res.setCookie && res.setCookie.includes('HttpOnly'));
    authCookie = extractTokenCookie(res.setCookie);
    assert.ok(authCookie.startsWith('token='));
  });

  await test('Duplicate registration is prevented (409 Conflict)', async () => {
    const res = await request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate User',
        email: 'testuser@example.com',
        password: 'password123',
      }),
    });
    assert.strictEqual(res.status, 409);
  });

  await test('Invalid login credentials are rejected (401)', async () => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'testuser@example.com',
        password: 'wrongpassword',
      }),
    });
    assert.strictEqual(res.status, 401);
  });

  await test('Valid login works, returns token, and /api/auth/session + /api/auth/me stay authenticated', async () => {
    const loginRes = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'testuser@example.com',
        password: 'password123',
      }),
    });
    assert.strictEqual(loginRes.status, 200);
    assert.ok(loginRes.body.token, 'Expected JWT token in login response');
    authCookie = extractTokenCookie(loginRes.setCookie);

    const meRes = await request('/api/auth/me', {
      headers: { Cookie: authCookie },
    });
    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(meRes.body.user.email, 'testuser@example.com');

    // Also verify Bearer token works across refresh / cross-origin (fixes repeated login loop)
    const sessionBearer = await request('/api/auth/session', {
      headers: { Authorization: `Bearer ${loginRes.body.token}` },
    });
    assert.strictEqual(sessionBearer.status, 200);
    assert.strictEqual(sessionBearer.body.authenticated, true);
    assert.strictEqual(sessionBearer.body.user.email, 'testuser@example.com');
    assert.strictEqual(sessionBearer.setCookie, null, 'GET /api/auth/session should not mint a new cookie');

    // Verify a stale/invalid cookie cannot shadow a valid Bearer token
    const sessionStaleCookie = await request('/api/auth/session', {
      headers: {
        Cookie: 'token=invalid.stale.jwt',
        Authorization: `Bearer ${loginRes.body.token}`,
      },
    });
    assert.strictEqual(sessionStaleCookie.status, 200);
    assert.strictEqual(sessionStaleCookie.body.authenticated, true);
    assert.strictEqual(sessionStaleCookie.body.user.email, 'testuser@example.com');
  });

  await test('Protected routes reject unauthorized users (401)', async () => {
    const meRes = await request('/api/auth/me');
    assert.strictEqual(meRes.status, 401);

    const orderRes = await request('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [], shippingAddress: {} }),
    });
    assert.strictEqual(orderRes.status, 401);
  });

  await test('Checkout creates order in MongoDB, calculates server total, and reduces variant stock', async () => {
    const target = seededProducts[0];
    const variant = target.variants[0];
    const initialStock = variant.stock;
    const qty = 2;

    const orderRes = await request('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie,
      },
      body: JSON.stringify({
        items: [{ productId: target._id, quantity: qty, price: 1, selectedSize: variant.availableSizes[0], selectedColor: variant.colorName }],
        shippingAddress: {
          fullName: 'Test User',
          email: 'testuser@example.com',
          phone: '03001234567',
          address: '42 Mall Road',
          city: 'Lahore',
        },
      }),
    });

    assert.strictEqual(orderRes.status, 201);
    assert.ok(orderRes.body.order.orderId.startsWith('ORD-'));
    assert.strictEqual(orderRes.body.order.paymentMethod, 'Cash on Delivery');
    assert.strictEqual(orderRes.body.order.items[0].selectedColor, variant.colorName);

    const unitPrice = target.discountPrice && target.discountPrice < target.basePrice ? target.discountPrice : target.basePrice;
    const expectedSubtotal = Number((unitPrice * qty).toFixed(2));
    const expectedShipping = expectedSubtotal >= 5000 ? 0 : 250;
    const expectedTotal = Number((expectedSubtotal + expectedShipping).toFixed(2));
    assert.strictEqual(orderRes.body.order.totalAmount, expectedTotal);

    const updatedProduct = await Product.findById(target._id);
    const updatedVariant = updatedProduct.variants.find((v) => v.colorName === variant.colorName);
    assert.strictEqual(updatedVariant.stock, initialStock - qty);
  });

  await test('Failed order due to insufficient variant stock does not partially update inventory', async () => {
    const first = seededProducts[1];
    const second = seededProducts[2];
    const firstVar = first.variants[0];
    const secondVar = second.variants[0];

    const orderRes = await request('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie,
      },
      body: JSON.stringify({
        items: [
          { productId: first._id, quantity: 1, selectedColor: firstVar.colorName, selectedSize: firstVar.availableSizes[0] },
          { productId: second._id, quantity: secondVar.stock + 999, selectedColor: secondVar.colorName, selectedSize: secondVar.availableSizes[0] },
        ],
        shippingAddress: {
          fullName: 'Test User',
          email: 'testuser@example.com',
          phone: '03001234567',
          address: '42 Mall Road',
          city: 'Lahore',
        },
      }),
    });

    assert.strictEqual(orderRes.status, 400);
    const firstAfter = (await Product.findById(first._id)).variants.find((v) => v.colorName === firstVar.colorName).stock;
    const secondAfter = (await Product.findById(second._id)).variants.find((v) => v.colorName === secondVar.colorName).stock;
    assert.strictEqual(firstAfter, firstVar.stock);
    assert.strictEqual(secondAfter, secondVar.stock);
  });

  await test('Flagship jacket-001 has 4 same-garment color variants and updates variant stocks independently', async () => {
    const jacket = seededProducts.find((p) => p.productCode === 'jacket-001');
    assert.ok(jacket, 'Expected jacket-001 to exist');
    assert.strictEqual(jacket.name, 'Premium Classic Puffer Jacket');
    assert.strictEqual(jacket.variants.length, 4);
    const colors = jacket.variants.map((v) => v.colorName);
    assert.deepStrictEqual(colors, ['Black', 'White', 'Ice Blue', 'Beige']);

    // All 4 variants have dedicated AI-generated color images
    const baseImages = new Set(jacket.variants.map((v) => v.images[0]));
    assert.strictEqual(baseImages.size, 4);
    assert.ok(jacket.variants.every((v) => v.images[0].startsWith('assets/images/puffer-')));

    const orderRes = await request('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({
        items: [
          { productId: jacket._id, quantity: 1, selectedColor: 'Black', selectedSize: 'M' },
          { productId: jacket._id, quantity: 1, selectedColor: 'White', selectedSize: 'L' },
        ],
        shippingAddress: {
          fullName: 'Test User',
          email: 'testuser@example.com',
          phone: '03001234567',
          address: '42 Mall Road',
          city: 'Lahore',
        },
      }),
    });

    assert.strictEqual(orderRes.status, 201);
    assert.strictEqual(orderRes.body.order.items.length, 2);

    const updated = await Product.findById(jacket._id);
    assert.strictEqual(updated.variants.find((v) => v.colorName === 'Black').stock, 11);
    assert.strictEqual(updated.variants.find((v) => v.colorName === 'White').stock, 7);
    assert.strictEqual(updated.variants.find((v) => v.colorName === 'Ice Blue').stock, 10);
    assert.strictEqual(updated.variants.find((v) => v.colorName === 'Beige').stock, 6);
  });

  await test('GET /api/orders/my-orders returns user orders', async () => {
    const res = await request('/api/orders/my-orders', {
      headers: { Cookie: authCookie },
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.count, 2);
    const dbCount = await Order.countDocuments();
    assert.strictEqual(dbCount, 2);
  });

  await test('Promo validation, discounted order, order cancellation (stock restore), and product reviews work', async () => {
    const promoOk = await request('/api/orders/validate-promo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ promoCode: 'WINTER10', subtotal: 5000 }),
    });
    assert.strictEqual(promoOk.status, 200);
    assert.strictEqual(promoOk.body.discountAmount, 500);
    assert.strictEqual(promoOk.body.totalAmount, 4500);

    const promoBad = await request('/api/orders/validate-promo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ promoCode: 'INVALID99', subtotal: 5000 }),
    });
    assert.strictEqual(promoBad.status, 400);

    const target = seededProducts[3];
    const variant = target.variants[0];
    const beforeStock = (await Product.findById(target._id)).variants.find((v) => v.colorName === variant.colorName).stock;

    const orderRes = await request('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({
        items: [{ productId: target._id, quantity: 1, selectedColor: variant.colorName, selectedSize: variant.availableSizes[0] }],
        promoCode: 'WINTER10',
        shippingAddress: {
          fullName: 'Test User',
          email: 'testuser@example.com',
          phone: '03001234567',
          address: '42 Mall Road',
          city: 'Lahore',
        },
      }),
    });
    assert.strictEqual(orderRes.status, 201);
    assert.strictEqual(orderRes.body.order.promoCode, 'WINTER10');
    assert.ok(orderRes.body.order.discountAmount > 0);

    const cancelRes = await request(`/api/orders/${orderRes.body.order.orderId}/cancel`, {
      method: 'PATCH',
      headers: { Cookie: authCookie },
    });
    assert.strictEqual(cancelRes.status, 200);
    assert.strictEqual(cancelRes.body.order.orderStatus, 'Cancelled');

    const afterStock = (await Product.findById(target._id)).variants.find((v) => v.colorName === variant.colorName).stock;
    assert.strictEqual(afterStock, beforeStock);

    const reviewRes = await request(`/api/products/${target._id}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: authCookie },
      body: JSON.stringify({ rating: 5, comment: 'Warm, structured fit, and clean stitching.' }),
    });
    assert.strictEqual(reviewRes.status, 201);
    assert.strictEqual(reviewRes.body.reviewCount, 1);
    assert.strictEqual(reviewRes.body.rating, 5);
  });

  await test('Logout clears auth cookie', async () => {
    const res = await request('/api/auth/logout', { method: 'POST' });
    assert.strictEqual(res.status, 200);
    assert.ok(res.setCookie && res.setCookie.includes('token=;'));
  });

  await mongoose.connection.close();
  await server.close();
  await mongoServer.stop();

  const failed = results.filter((r) => !r.passed);
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} tests passed.`);
  process.exit(failed.length > 0 ? 1 : 0);
}

runTests().catch(async (err) => {
  console.error('Test runner crashed:', err);
  if (server) server.close();
  if (mongoServer) await mongoServer.stop();
  process.exit(1);
});
