const express = require('express');
const session = require('express-session');
const path = require('path');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const { all, get, run } = require('./db');

function parsePositiveInt(v, fallback) {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) return fallback;
  return n;
}

function createCsrfToken() {
  return crypto.randomBytes(24).toString('hex');
}

async function verifyPakasirTransaction({ baseUrl, project, apiKey, orderId, amount }) {
  const url = `${baseUrl}/api/transactiondetail?project=${encodeURIComponent(project)}&amount=${encodeURIComponent(amount)}&order_id=${encodeURIComponent(orderId)}&api_key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, { method: 'GET' });
  if (!res.ok) throw new Error(`Pakasir detail failed: ${res.status}`);
  const data = await res.json();
  return data?.transaction || null;
}

function startAdminApp(options = {}) {
  const onDepositCompleted = options.onDepositCompleted;
  const onManualBalanceAdded = options.onManualBalanceAdded;
  const onOrderStatusChanged = options.onOrderStatusChanged;

  const app = express();
  const port = Number(process.env.ADMIN_PORT || 3001);
  const adminUser = process.env.ADMIN_USER || 'admin';
  const adminPassHash = process.env.ADMIN_PASS_HASH || '';
  const isProd = process.env.NODE_ENV === 'production';
  const pakasirBaseUrl = process.env.PAKASIR_BASE_URL || 'https://app.pakasir.com';
  const pakasirProject = process.env.PAKASIR_PROJECT || '';
  const pakasirApiKey = process.env.PAKASIR_API_KEY || '';

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '..', 'views'));
  app.set('trust proxy', 1);

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(express.json({ limit: '64kb' }));
  app.use(express.urlencoded({ extended: false, limit: '32kb' }));

  app.use(
    session({
      name: 'tgshop_admin_sid',
      secret: process.env.ADMIN_SESSION_SECRET || 'change-me-please',
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: 1000 * 60 * 60 * 8,
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
      },
    })
  );

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 8,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Terlalu banyak percobaan login, coba lagi 15 menit lagi.',
  });

  app.use((req, res, next) => {
    if (!req.session.csrfToken) req.session.csrfToken = createCsrfToken();
    res.locals.csrfToken = req.session.csrfToken;
    next();
  });

  function mustAuth(req, res, next) {
    if (req.session?.isAdmin) return next();
    if (req.path.startsWith('/panel-api/')) {
      return res.status(401).json({ ok: false, error: 'unauthorized' });
    }
    return res.redirect('/admin/login');
  }

  function mustCsrf(req, res, next) {
    if (req.method !== 'POST' && req.method !== 'PUT' && req.method !== 'DELETE' && req.method !== 'PATCH') return next();
    const token = req.body?._csrf || req.headers['x-csrf-token'];
    if (!token || token !== req.session.csrfToken) {
      if (req.path.startsWith('/panel-api/')) return res.status(403).json({ ok: false, error: 'csrf invalid' });
      return res.status(403).send('CSRF token invalid');
    }
    return next();
  }

  app.get('/panel-api/auth/session', (req, res) => {
    return res.json({ ok: true, isAdmin: !!req.session?.isAdmin, csrfToken: req.session?.csrfToken || null });
  });

  app.post('/panel-api/auth/login', async (req, res) => {
    const { username, password } = req.body || {};
    if (!adminPassHash) return res.status(500).json({ ok: false, error: 'admin hash not set' });

    const userOk = username === adminUser;
    const passOk = await bcrypt.compare(password || '', adminPassHash);
    if (!userOk || !passOk) return res.status(401).json({ ok: false, error: 'invalid credentials' });

    req.session.isAdmin = true;
    req.session.csrfToken = createCsrfToken();
    return res.json({ ok: true, csrfToken: req.session.csrfToken });
  });

  app.post('/panel-api/auth/logout', mustAuth, mustCsrf, (req, res) => {
    req.session.destroy(() => res.json({ ok: true }));
  });

  app.get('/panel-api/overview', mustAuth, async (_req, res) => {
    try {
      const stats = {
        users: (await get('SELECT COUNT(*) as c FROM users'))?.c || 0,
        platforms: (await get('SELECT COUNT(*) as c FROM product_platforms'))?.c || 0,
        packages: (await get('SELECT COUNT(*) as c FROM product_packages'))?.c || 0,
        coupons: (await get('SELECT COUNT(*) as c FROM coupons WHERE is_active = 1'))?.c || 0,
        orders: (await get('SELECT COUNT(*) as c FROM orders'))?.c || 0,
        pendingDeposits: (await get("SELECT COUNT(*) as c FROM deposits WHERE status = 'pending'"))?.c || 0,
      };

      const recentOrders = await all(`
        SELECT o.id, o.product_name, o.price, o.status, u.first_name
        FROM orders o
        JOIN users u ON u.id = o.user_id
        ORDER BY o.id DESC
        LIMIT 10
      `);

      const pendingDeposits = await all(`
        SELECT d.id, d.order_id, d.amount, u.first_name, u.username
        FROM deposits d
        JOIN users u ON u.id = d.user_id
        WHERE d.status = 'pending'
        ORDER BY d.id DESC
        LIMIT 10
      `);

      return res.json({ stats, recentOrders, pendingDeposits });
    } catch (e) {
      return res.status(500).json({ error: 'failed' });
    }
  });

  app.post('/webhook/pakasir', async (req, res) => {
    try {
      const payload = req.body || {};
      const amount = Number(payload.amount || 0);
      const orderId = String(payload.order_id || '');
      const project = String(payload.project || '');
      const status = String(payload.status || '').toLowerCase();
      const paymentMethod = payload.payment_method ? String(payload.payment_method) : null;
      const completedAt = payload.completed_at ? String(payload.completed_at) : null;

      if (!orderId || !amount || !project) return res.status(400).json({ ok: false, error: 'invalid payload' });
      if (!pakasirProject || !pakasirApiKey) return res.status(500).json({ ok: false, error: 'gateway not configured' });
      if (project !== pakasirProject) return res.status(400).json({ ok: false, error: 'project mismatch' });
      if (status !== 'completed') return res.json({ ok: true, skipped: 'status not completed' });

      const dep = await get(
        `SELECT d.*, u.telegram_id, u.first_name
         FROM deposits d
         JOIN users u ON u.id = d.user_id
         WHERE d.order_id = ?
         LIMIT 1`,
        [orderId]
      );
      if (!dep) return res.status(404).json({ ok: false, error: 'deposit not found' });
      if (dep.status === 'completed') return res.json({ ok: true, idempotent: true });
      if (Number(dep.amount) !== amount) return res.status(400).json({ ok: false, error: 'amount mismatch' });

      const tx = await verifyPakasirTransaction({
        baseUrl: pakasirBaseUrl,
        project: pakasirProject,
        apiKey: pakasirApiKey,
        orderId,
        amount,
      });

      if (!tx || String(tx.status || '').toLowerCase() !== 'completed') {
        return res.status(400).json({ ok: false, error: 'transaction not completed on verification' });
      }

      await run('UPDATE users SET balance = balance + ? WHERE id = ?', [amount, dep.user_id]);
      await run(
        "UPDATE deposits SET status = 'completed', payment_method = ?, completed_at = ? WHERE id = ?",
        [paymentMethod || tx.payment_method || null, completedAt || tx.completed_at || null, dep.id]
      );

      if (typeof onDepositCompleted === 'function') {
        await onDepositCompleted({
          telegramId: dep.telegram_id,
          firstName: dep.first_name,
          amount,
          orderId,
          paymentMethod: paymentMethod || tx.payment_method || null,
          completedAt: completedAt || tx.completed_at || null,
        });
      }

      return res.json({ ok: true });
    } catch (err) {
      console.error('Webhook Pakasir error:', err);
      return res.status(500).json({ ok: false });
    }
  });

  app.get('/admin/login', (req, res) => res.render('login', { error: null }));

  app.post('/admin/login', loginLimiter, mustCsrf, async (req, res) => {
    const { username, password } = req.body;
    if (!adminPassHash) return res.status(500).render('login', { error: 'ADMIN_PASS_HASH belum di-set.' });

    const userOk = username === adminUser;
    const passOk = await bcrypt.compare(password || '', adminPassHash);

    if (userOk && passOk) {
      req.session.isAdmin = true;
      req.session.csrfToken = createCsrfToken();
      return res.redirect('/admin');
    }
    return res.status(401).render('login', { error: 'Username/password salah' });
  });

  app.post('/admin/logout', mustAuth, mustCsrf, (req, res) => req.session.destroy(() => res.redirect('/admin/login')));

  app.get('/admin', mustAuth, async (req, res) => {
    const stats = {
      users: await get('SELECT COUNT(*) as c FROM users'),
      products: await get('SELECT COUNT(*) as c FROM product_packages'),
      platforms: await get('SELECT COUNT(*) as c FROM product_platforms'),
      adminUsers: await get('SELECT COUNT(*) as c FROM admin_users WHERE is_active = 1'),
      coupons: await get('SELECT COUNT(*) as c FROM coupons WHERE is_active = 1'),
      orders: await get('SELECT COUNT(*) as c FROM orders'),
      pendingDeposits: await get("SELECT COUNT(*) as c FROM deposits WHERE status = 'pending'"),
    };

    const recentOrders = await all(`
      SELECT o.*, u.telegram_id, u.first_name
      FROM orders o
      JOIN users u ON u.id = o.user_id
      ORDER BY o.id DESC
      LIMIT 20
    `);

    const pendingDeposits = await all(`
      SELECT d.*, u.telegram_id, u.first_name, u.username
      FROM deposits d
      JOIN users u ON u.id = d.user_id
      WHERE d.status = 'pending'
      ORDER BY d.id DESC
      LIMIT 20
    `);

    res.render('dashboard', { stats, recentOrders, pendingDeposits });
  });

  app.get('/admin/users', mustAuth, async (req, res) => {
    const users = await all('SELECT * FROM users ORDER BY id DESC LIMIT 200');
    const adminUsers = await all('SELECT * FROM admin_users ORDER BY id DESC');
    res.render('users', { users, adminUsers });
  });

  app.post('/admin/users/:id/add-balance', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    const amount = parsePositiveInt(req.body.amount, 0);
    if (!id || amount <= 0) return res.redirect('/admin/users');

    await run('UPDATE users SET balance = balance + ? WHERE id = ?', [amount, id]);
    const user = await get('SELECT * FROM users WHERE id = ?', [id]);

    if (typeof onManualBalanceAdded === 'function') {
      await onManualBalanceAdded({ telegramId: user.telegram_id, amount, balance: user.balance });
    }

    res.redirect('/admin/users');
  });

  app.post('/admin/admin-users', mustAuth, mustCsrf, async (req, res) => {
    const telegramId = parsePositiveInt(req.body.telegram_id, 0);
    const displayName = String(req.body.display_name || '').trim();
    if (!telegramId) return res.redirect('/admin/users');

    await run(
      `INSERT INTO admin_users (telegram_id, display_name, is_active)
       VALUES (?, ?, 1)
       ON CONFLICT(telegram_id) DO UPDATE SET
         display_name = excluded.display_name,
         is_active = 1`,
      [telegramId, displayName || null]
    );

    res.redirect('/admin/users');
  });

  app.post('/admin/admin-users/:id/toggle', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    if (!id) return res.redirect('/admin/users');
    const row = await get('SELECT * FROM admin_users WHERE id = ?', [id]);
    if (!row) return res.redirect('/admin/users');
    await run('UPDATE admin_users SET is_active = ? WHERE id = ?', [row.is_active ? 0 : 1, id]);
    res.redirect('/admin/users');
  });

  app.get('/admin/coupons', mustAuth, async (req, res) => {
    const coupons = await all('SELECT * FROM coupons ORDER BY id DESC');
    const usages = await all(`
      SELECT cu.*, c.code, u.telegram_id
      FROM coupon_usages cu
      JOIN coupons c ON c.id = cu.coupon_id
      JOIN users u ON u.id = cu.user_id
      ORDER BY cu.id DESC
      LIMIT 100
    `);
    res.render('coupons', { coupons, usages });
  });

  app.post('/admin/coupons', mustAuth, mustCsrf, async (req, res) => {
    const codeRaw = String(req.body.code || '').trim().toUpperCase();
    const autoGenerate = String(req.body.auto_generate || '') === '1';
    const code = autoGenerate
      ? `CPN${Math.random().toString(36).slice(2, 8).toUpperCase()}`
      : codeRaw;

    const discountType = String(req.body.discount_type || 'percent') === 'amount' ? 'amount' : 'percent';
    const discountValue = parsePositiveInt(req.body.discount_value, 0);
    const maxUsagePerUser = parsePositiveInt(req.body.max_usage_per_user, 1);
    const totalQuota = parsePositiveInt(req.body.total_quota, 1);
    const startsAt = String(req.body.starts_at || '').trim() || null;
    const expiresAt = String(req.body.expires_at || '').trim() || null;

    if (!code || discountValue <= 0) return res.redirect('/admin/coupons');

    await run(
      `INSERT INTO coupons
      (code, discount_type, discount_value, max_usage_per_user, total_quota, starts_at, expires_at, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [code, discountType, discountValue, maxUsagePerUser, totalQuota, startsAt, expiresAt]
    );

    res.redirect('/admin/coupons');
  });

  app.post('/admin/coupons/:id/toggle', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    const row = await get('SELECT * FROM coupons WHERE id = ?', [id]);
    if (!row) return res.redirect('/admin/coupons');
    await run('UPDATE coupons SET is_active = ? WHERE id = ?', [row.is_active ? 0 : 1, id]);
    res.redirect('/admin/coupons');
  });

  app.get('/admin/products', mustAuth, async (req, res) => {
    const platforms = await all('SELECT * FROM product_platforms ORDER BY id DESC');
    const packages = await all(`
      SELECT k.*, p.name as platform_name
      FROM product_packages k
      JOIN product_platforms p ON p.id = k.platform_id
      ORDER BY k.id DESC
    `);
    res.render('products', { platforms, packages });
  });

  app.post('/admin/platforms', mustAuth, mustCsrf, async (req, res) => {
    const name = String(req.body.name || '').trim();
    const category = String(req.body.category || 'General').trim() || 'General';
    if (!name) return res.redirect('/admin/products');
    await run('INSERT INTO product_platforms (name, category, is_active) VALUES (?, ?, 1)', [name.slice(0, 100), category.slice(0, 50)]);
    res.redirect('/admin/products');
  });

  app.post('/admin/platforms/:id/update', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    const name = String(req.body.name || '').trim();
    const category = String(req.body.category || 'General').trim() || 'General';
    const isActive = Number(req.body.is_active) === 1 ? 1 : 0;
    if (!id || !name) return res.redirect('/admin/products');
    await run('UPDATE product_platforms SET name=?, category=?, is_active=? WHERE id=?', [name.slice(0, 100), category.slice(0, 50), isActive, id]);
    res.redirect('/admin/products');
  });

  app.post('/admin/packages', mustAuth, mustCsrf, async (req, res) => {
    const platformId = parsePositiveInt(req.body.platform_id, 0);
    const name = String(req.body.name || '').trim();
    const duration = parsePositiveInt(req.body.duration_months, 1);
    const price = parsePositiveInt(req.body.price, 0);
    const stock = Number.isFinite(Number(req.body.stock)) ? Math.max(0, Number(req.body.stock)) : 0;
    const description = String(req.body.description || '').trim();
    const rules = String(req.body.rules || '').trim();

    if (!platformId || !name || price <= 0) return res.redirect('/admin/products');

    await run(
      `INSERT INTO product_packages
      (platform_id, name, duration_months, price, stock, description, rules, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [platformId, name.slice(0, 120), duration, price, stock, description.slice(0, 600), rules.slice(0, 600)]
    );
    res.redirect('/admin/products');
  });

  app.post('/admin/packages/:id/update', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    const platformId = parsePositiveInt(req.body.platform_id, 0);
    const name = String(req.body.name || '').trim();
    const duration = parsePositiveInt(req.body.duration_months, 1);
    const price = parsePositiveInt(req.body.price, 0);
    const stock = Number.isFinite(Number(req.body.stock)) ? Math.max(0, Number(req.body.stock)) : 0;
    const description = String(req.body.description || '').trim();
    const rules = String(req.body.rules || '').trim();
    const isActive = Number(req.body.is_active) === 1 ? 1 : 0;

    if (!id || !platformId || !name || price <= 0) return res.redirect('/admin/products');

    await run(
      `UPDATE product_packages
       SET platform_id=?, name=?, duration_months=?, price=?, stock=?, description=?, rules=?, is_active=?
       WHERE id=?`,
      [platformId, name.slice(0, 120), duration, price, stock, description.slice(0, 600), rules.slice(0, 600), isActive, id]
    );
    res.redirect('/admin/products');
  });

  app.post('/admin/orders/:id/deliver', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    if (!id) return res.redirect('/admin');

    const order = await get(`SELECT o.*, u.telegram_id FROM orders o JOIN users u ON u.id=o.user_id WHERE o.id=?`, [id]);
    if (!order || order.status !== 'paid_waiting_manual') return res.redirect('/admin');

    await run("UPDATE orders SET status='delivered', completed_at=CURRENT_TIMESTAMP WHERE id=?", [id]);

    if (typeof onOrderStatusChanged === 'function') {
      await onOrderStatusChanged({ telegramId: order.telegram_id, status: 'delivered', order });
    }

    res.redirect('/admin');
  });

  app.post('/admin/orders/:id/refund', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    if (!id) return res.redirect('/admin');

    const order = await get(`SELECT o.*, u.telegram_id FROM orders o JOIN users u ON u.id=o.user_id WHERE o.id=?`, [id]);
    if (!order || order.status !== 'paid_waiting_manual') return res.redirect('/admin');

    await run('UPDATE users SET balance = balance + ? WHERE id = ?', [order.price, order.user_id]);
    await run('UPDATE product_packages SET stock = stock + 1 WHERE id = ?', [order.product_id]);
    await run("UPDATE orders SET status='refunded', completed_at=CURRENT_TIMESTAMP WHERE id=?", [id]);

    if (typeof onOrderStatusChanged === 'function') {
      await onOrderStatusChanged({ telegramId: order.telegram_id, status: 'refunded', order });
    }

    res.redirect('/admin');
  });

  // Panel API - Users
  app.get('/panel-api/users', mustAuth, async (_req, res) => {
    const users = await all('SELECT * FROM users ORDER BY id DESC LIMIT 300');
    const adminUsers = await all('SELECT * FROM admin_users ORDER BY id DESC');
    res.json({ ok: true, users, adminUsers });
  });

  app.post('/panel-api/users/:id/add-balance', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    const amount = parsePositiveInt(req.body.amount, 0);
    if (!id || amount <= 0) return res.status(400).json({ ok: false, error: 'invalid params' });

    await run('UPDATE users SET balance = balance + ? WHERE id = ?', [amount, id]);
    const user = await get('SELECT * FROM users WHERE id = ?', [id]);
    if (typeof onManualBalanceAdded === 'function') {
      await onManualBalanceAdded({ telegramId: user.telegram_id, amount, balance: user.balance });
    }
    return res.json({ ok: true, user });
  });

  app.post('/panel-api/admin-users', mustAuth, mustCsrf, async (req, res) => {
    const telegramId = parsePositiveInt(req.body.telegram_id, 0);
    const displayName = String(req.body.display_name || '').trim();
    if (!telegramId) return res.status(400).json({ ok: false, error: 'invalid telegram id' });

    await run(
      `INSERT INTO admin_users (telegram_id, display_name, is_active)
       VALUES (?, ?, 1)
       ON CONFLICT(telegram_id) DO UPDATE SET
         display_name = excluded.display_name,
         is_active = 1`,
      [telegramId, displayName || null]
    );
    return res.json({ ok: true });
  });

  app.post('/panel-api/admin-users/:id/toggle', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    const row = await get('SELECT * FROM admin_users WHERE id = ?', [id]);
    if (!row) return res.status(404).json({ ok: false, error: 'not found' });
    await run('UPDATE admin_users SET is_active = ? WHERE id = ?', [row.is_active ? 0 : 1, id]);
    return res.json({ ok: true });
  });

  // Panel API - Catalog
  app.get('/panel-api/products', mustAuth, async (_req, res) => {
    const platforms = await all('SELECT * FROM product_platforms ORDER BY id DESC');
    const packages = await all(`SELECT k.*, p.name as platform_name FROM product_packages k JOIN product_platforms p ON p.id = k.platform_id ORDER BY k.id DESC`);
    res.json({ ok: true, platforms, packages });
  });

  app.post('/panel-api/platforms', mustAuth, mustCsrf, async (req, res) => {
    const name = String(req.body.name || '').trim();
    const category = String(req.body.category || 'General').trim() || 'General';
    if (!name) return res.status(400).json({ ok: false, error: 'name required' });
    await run('INSERT INTO product_platforms (name, category, is_active) VALUES (?, ?, 1)', [name.slice(0, 100), category.slice(0, 50)]);
    res.json({ ok: true });
  });

  app.post('/panel-api/platforms/:id/update', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    const name = String(req.body.name || '').trim();
    const category = String(req.body.category || 'General').trim() || 'General';
    const isActive = Number(req.body.is_active) === 1 ? 1 : 0;
    if (!id || !name) return res.status(400).json({ ok: false, error: 'invalid params' });
    await run('UPDATE product_platforms SET name=?, category=?, is_active=? WHERE id=?', [name.slice(0, 100), category.slice(0, 50), isActive, id]);
    res.json({ ok: true });
  });

  app.post('/panel-api/packages', mustAuth, mustCsrf, async (req, res) => {
    const platformId = parsePositiveInt(req.body.platform_id, 0);
    const name = String(req.body.name || '').trim();
    const duration = parsePositiveInt(req.body.duration_months, 1);
    const price = parsePositiveInt(req.body.price, 0);
    const stock = Number.isFinite(Number(req.body.stock)) ? Math.max(0, Number(req.body.stock)) : 0;
    const description = String(req.body.description || '').trim();
    const rules = String(req.body.rules || '').trim();
    if (!platformId || !name || price <= 0) return res.status(400).json({ ok: false, error: 'invalid params' });
    await run(
      `INSERT INTO product_packages (platform_id, name, duration_months, price, stock, description, rules, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [platformId, name.slice(0, 120), duration, price, stock, description.slice(0, 600), rules.slice(0, 600)]
    );
    res.json({ ok: true });
  });

  app.post('/panel-api/packages/:id/update', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    const platformId = parsePositiveInt(req.body.platform_id, 0);
    const name = String(req.body.name || '').trim();
    const duration = parsePositiveInt(req.body.duration_months, 1);
    const price = parsePositiveInt(req.body.price, 0);
    const stock = Number.isFinite(Number(req.body.stock)) ? Math.max(0, Number(req.body.stock)) : 0;
    const description = String(req.body.description || '').trim();
    const rules = String(req.body.rules || '').trim();
    const isActive = Number(req.body.is_active) === 1 ? 1 : 0;
    if (!id || !platformId || !name || price <= 0) return res.status(400).json({ ok: false, error: 'invalid params' });
    await run(
      `UPDATE product_packages SET platform_id=?, name=?, duration_months=?, price=?, stock=?, description=?, rules=?, is_active=? WHERE id=?`,
      [platformId, name.slice(0, 120), duration, price, stock, description.slice(0, 600), rules.slice(0, 600), isActive, id]
    );
    res.json({ ok: true });
  });

  // Panel API - Coupons
  app.get('/panel-api/coupons', mustAuth, async (_req, res) => {
    const coupons = await all('SELECT * FROM coupons ORDER BY id DESC');
    const usages = await all(`SELECT cu.*, c.code, u.telegram_id FROM coupon_usages cu JOIN coupons c ON c.id = cu.coupon_id JOIN users u ON u.id = cu.user_id ORDER BY cu.id DESC LIMIT 100`);
    res.json({ ok: true, coupons, usages });
  });

  app.post('/panel-api/coupons', mustAuth, mustCsrf, async (req, res) => {
    const codeRaw = String(req.body.code || '').trim().toUpperCase();
    const autoGenerate = String(req.body.auto_generate || '') === '1';
    const code = autoGenerate ? `CPN${Math.random().toString(36).slice(2, 8).toUpperCase()}` : codeRaw;
    const discountType = String(req.body.discount_type || 'percent') === 'amount' ? 'amount' : 'percent';
    const discountValue = parsePositiveInt(req.body.discount_value, 0);
    const maxUsagePerUser = parsePositiveInt(req.body.max_usage_per_user, 1);
    const totalQuota = parsePositiveInt(req.body.total_quota, 1);
    const startsAt = String(req.body.starts_at || '').trim() || null;
    const expiresAt = String(req.body.expires_at || '').trim() || null;
    if (!code || discountValue <= 0) return res.status(400).json({ ok: false, error: 'invalid params' });
    await run(
      `INSERT INTO coupons (code, discount_type, discount_value, max_usage_per_user, total_quota, starts_at, expires_at, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [code, discountType, discountValue, maxUsagePerUser, totalQuota, startsAt, expiresAt]
    );
    res.json({ ok: true });
  });

  app.post('/panel-api/coupons/:id/toggle', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    const row = await get('SELECT * FROM coupons WHERE id = ?', [id]);
    if (!row) return res.status(404).json({ ok: false, error: 'not found' });
    await run('UPDATE coupons SET is_active = ? WHERE id = ?', [row.is_active ? 0 : 1, id]);
    res.json({ ok: true });
  });

  // Panel API - Orders
  app.get('/panel-api/orders', mustAuth, async (_req, res) => {
    const orders = await all(`SELECT o.*, u.telegram_id, u.first_name FROM orders o JOIN users u ON u.id = o.user_id ORDER BY o.id DESC LIMIT 200`);
    res.json({ ok: true, orders });
  });

  app.post('/panel-api/orders/:id/deliver', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    const order = await get(`SELECT o.*, u.telegram_id FROM orders o JOIN users u ON u.id=o.user_id WHERE o.id=?`, [id]);
    if (!order || order.status !== 'paid_waiting_manual') return res.status(400).json({ ok: false, error: 'invalid order status' });
    await run("UPDATE orders SET status='delivered', completed_at=CURRENT_TIMESTAMP WHERE id=?", [id]);
    if (typeof onOrderStatusChanged === 'function') await onOrderStatusChanged({ telegramId: order.telegram_id, status: 'delivered', order });
    res.json({ ok: true });
  });

  app.post('/panel-api/orders/:id/refund', mustAuth, mustCsrf, async (req, res) => {
    const id = parsePositiveInt(req.params.id, 0);
    const order = await get(`SELECT o.*, u.telegram_id FROM orders o JOIN users u ON u.id=o.user_id WHERE o.id=?`, [id]);
    if (!order || order.status !== 'paid_waiting_manual') return res.status(400).json({ ok: false, error: 'invalid order status' });
    await run('UPDATE users SET balance = balance + ? WHERE id = ?', [order.price, order.user_id]);
    await run('UPDATE product_packages SET stock = stock + 1 WHERE id = ?', [order.product_id]);
    await run("UPDATE orders SET status='refunded', completed_at=CURRENT_TIMESTAMP WHERE id=?", [id]);
    if (typeof onOrderStatusChanged === 'function') await onOrderStatusChanged({ telegramId: order.telegram_id, status: 'refunded', order });
    res.json({ ok: true });
  });

  app.listen(port, () => {
    console.log(`Admin panel running on http://localhost:${port}/admin`);
  });
}

module.exports = { startAdminApp };
