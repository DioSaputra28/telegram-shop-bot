const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const dbPath = path.join(__dirname, '..', 'shop.db');
const db = new sqlite3.Database(dbPath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

async function ensureDepositColumns() {
  const columns = await all('PRAGMA table_info(deposits)');
  const names = new Set(columns.map((c) => c.name));

  if (!names.has('order_id')) await run('ALTER TABLE deposits ADD COLUMN order_id TEXT');
  if (!names.has('payment_method')) await run('ALTER TABLE deposits ADD COLUMN payment_method TEXT');
  if (!names.has('completed_at')) await run('ALTER TABLE deposits ADD COLUMN completed_at TEXT');
}

async function ensureLegacyProductColumns() {
  const columns = await all('PRAGMA table_info(products)');
  if (!columns.length) return;
  const names = new Set(columns.map((c) => c.name));

  if (!names.has('platform')) await run("ALTER TABLE products ADD COLUMN platform TEXT DEFAULT 'General'");
  if (!names.has('duration_months')) await run('ALTER TABLE products ADD COLUMN duration_months INTEGER DEFAULT 1');
  if (!names.has('description')) await run("ALTER TABLE products ADD COLUMN description TEXT DEFAULT ''");
  if (!names.has('rules')) await run("ALTER TABLE products ADD COLUMN rules TEXT DEFAULT ''");
  if (!names.has('is_active')) await run('ALTER TABLE products ADD COLUMN is_active INTEGER DEFAULT 1');
}

async function ensureNewCatalogTables() {
  await run(`CREATE TABLE IF NOT EXISTS product_platforms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    category TEXT DEFAULT 'General',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  await run(`CREATE TABLE IF NOT EXISTS product_packages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    platform_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    duration_months INTEGER NOT NULL DEFAULT 1,
    price INTEGER NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    description TEXT DEFAULT '',
    rules TEXT DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(platform_id) REFERENCES product_platforms(id)
  )`);
}

async function seedDefaultCatalogIfEmpty() {
  const c = await get('SELECT COUNT(*) as count FROM product_platforms');
  if (c && c.count > 0) return;

  const defaults = [
    {
      platform: 'Netflix',
      category: 'Streaming',
      packages: [
        { name: 'Netflix Premium 1 Bulan', duration: 1, price: 55000, stock: 25 },
        { name: 'Netflix Premium 3 Bulan', duration: 3, price: 150000, stock: 10 },
      ],
      description: 'Akun sharing Netflix Premium.',
      rules: '1 profile, dilarang ubah email/password, garansi replace jika akun bermasalah.'
    },
    {
      platform: 'Spotify',
      category: 'Music',
      packages: [
        { name: 'Spotify Premium 1 Bulan', duration: 1, price: 30000, stock: 30 }
      ],
      description: 'Akun Spotify Premium.',
      rules: 'Private plan, jangan ubah kredensial utama akun.'
    },
    {
      platform: 'YouTube',
      category: 'Streaming',
      packages: [
        { name: 'YouTube Premium 1 Bulan', duration: 1, price: 35000, stock: 20 }
      ],
      description: 'Akses YouTube Premium tanpa iklan.',
      rules: 'Invite family/email sesuai instruksi admin, tidak boleh resale.'
    }
  ];

  for (const item of defaults) {
    const p = await run('INSERT INTO product_platforms (name, category, is_active) VALUES (?, ?, 1)', [item.platform, item.category]);
    for (const pkg of item.packages) {
      await run(
        `INSERT INTO product_packages
        (platform_id, name, duration_months, price, stock, description, rules, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [p.lastID, pkg.name, pkg.duration, pkg.price, pkg.stock, item.description, item.rules]
      );
    }
  }
}

async function migrateLegacyProductsIfNeeded() {
  const pkgCount = await get('SELECT COUNT(*) as count FROM product_packages');
  if (pkgCount && pkgCount.count > 0) return;

  const legacy = await all('SELECT * FROM products');
  if (!legacy.length) return;

  for (const row of legacy) {
    const platformName = row.platform || 'General';
    let platform = await get('SELECT * FROM product_platforms WHERE name = ? LIMIT 1', [platformName]);
    if (!platform) {
      const res = await run('INSERT INTO product_platforms (name, category, is_active) VALUES (?, ?, ?)', [platformName, 'General', Number(row.is_active ?? 1)]);
      platform = await get('SELECT * FROM product_platforms WHERE id = ?', [res.lastID]);
    }

    await run(
      `INSERT INTO product_packages
      (platform_id, name, duration_months, price, stock, description, rules, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        platform.id,
        row.name,
        Number(row.duration_months || 1),
        Number(row.price || 0),
        Number(row.stock || 0),
        row.description || '',
        row.rules || '',
        Number(row.is_active ?? 1)
      ]
    );
  }
}

async function ensureCouponTables() {
  await run(`CREATE TABLE IF NOT EXISTS coupons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    discount_type TEXT NOT NULL DEFAULT 'percent',
    discount_value INTEGER NOT NULL,
    max_usage_per_user INTEGER NOT NULL DEFAULT 1,
    total_quota INTEGER NOT NULL DEFAULT 100,
    used_count INTEGER NOT NULL DEFAULT 0,
    starts_at TEXT,
    expires_at TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  await run(`CREATE TABLE IF NOT EXISTS coupon_usages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    coupon_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    order_id INTEGER,
    discount_amount INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(coupon_id) REFERENCES coupons(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
  )`);
}

async function ensureOrderColumns() {
  const columns = await all('PRAGMA table_info(orders)');
  const names = new Set(columns.map((c) => c.name));
  if (!names.has('status')) await run("ALTER TABLE orders ADD COLUMN status TEXT DEFAULT 'paid_waiting_manual'");
  if (!names.has('completed_at')) await run('ALTER TABLE orders ADD COLUMN completed_at TEXT');
}

async function ensureAdminUsersTable() {
  await run(`CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id INTEGER UNIQUE NOT NULL,
    display_name TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  const raw = String(process.env.ADMIN_TELEGRAM_IDS || '').trim();
  if (!raw) return;
  const ids = raw.split(',').map((x) => Number(String(x).trim())).filter((x) => Number.isInteger(x) && x > 0);
  for (const id of ids) {
    await run(
      `INSERT INTO admin_users (telegram_id, is_active)
       VALUES (?, 1)
       ON CONFLICT(telegram_id) DO UPDATE SET is_active = 1`,
      [id]
    );
  }
}

async function initDb() {
  await run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id INTEGER UNIQUE NOT NULL,
    username TEXT,
    first_name TEXT,
    balance INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Keep legacy table for backward compatibility/migration
  await run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price INTEGER NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  await ensureLegacyProductColumns();

  await ensureNewCatalogTables();

  await run(`CREATE TABLE IF NOT EXISTS deposits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    order_id TEXT,
    payment_method TEXT,
    completed_at TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  )`);
  await ensureDepositColumns();

  await run(`CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    price INTEGER NOT NULL,
    status TEXT DEFAULT 'paid_waiting_manual',
    completed_at TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  )`);
  await ensureOrderColumns();
  await ensureAdminUsersTable();
  await ensureCouponTables();

  await seedDefaultCatalogIfEmpty();
  await migrateLegacyProductsIfNeeded();
}

async function upsertUser(tgUser) {
  await run(
    `INSERT INTO users (telegram_id, username, first_name)
     VALUES (?, ?, ?)
     ON CONFLICT(telegram_id) DO UPDATE SET
       username=excluded.username,
       first_name=excluded.first_name`,
    [tgUser.id, tgUser.username || null, tgUser.first_name || null]
  );

  return get('SELECT * FROM users WHERE telegram_id = ?', [tgUser.id]);
}

module.exports = { db, run, get, all, initDb, upsertUser };
