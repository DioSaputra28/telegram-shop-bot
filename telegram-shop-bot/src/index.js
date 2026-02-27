require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const QRCode = require('qrcode');
const { initDb, upsertUser, get, all, run } = require('./db');
const {
  mainMenuKeyboard,
  platformsKeyboard,
  packagesKeyboard,
  productDetailKeyboard,
  balanceKeyboard,
  backKeyboard
} = require('./keyboards');
const { startAdminApp } = require('./admin');

const token = process.env.BOT_TOKEN;
const pakasirProject = process.env.PAKASIR_PROJECT || 'pro-apps';
const pakasirApiKey = process.env.PAKASIR_API_KEY || '';
const pakasirBaseUrl = process.env.PAKASIR_BASE_URL || 'https://app.pakasir.com';
const pakasirQrisOnly = String(process.env.PAKASIR_QRIS_ONLY || '1') === '1';

if (!token) {
  console.error('BOT_TOKEN belum diset. Copy .env.example jadi .env lalu isi token.');
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });
const userStates = new Map();

function money(n) {
  return `Rp${Number(n).toLocaleString('id-ID')}`;
}

function formatDateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }) + ' WIB';
}

async function getActiveAdminTelegramIds() {
  const rows = await all('SELECT telegram_id FROM admin_users WHERE is_active = 1');
  return rows.map((r) => Number(r.telegram_id)).filter((x) => Number.isInteger(x) && x > 0);
}

async function notifyAdmins(text) {
  const ids = await getActiveAdminTelegramIds();
  for (const id of ids) {
    try {
      await bot.sendMessage(id, text);
    } catch (e) {
      console.error('Failed notify admin', id, e?.message || e);
    }
  }
}

function makeOrderId(userId) {
  const t = Date.now().toString(36).toUpperCase();
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `DEP-${userId}-${t}${r}`;
}

function makePakasirPayUrl({ project, amount, orderId }) {
  const base = `${pakasirBaseUrl}/pay/${encodeURIComponent(project)}/${encodeURIComponent(amount)}`;
  const p = new URLSearchParams({ order_id: orderId });
  if (pakasirQrisOnly) p.set('qris_only', '1');
  return `${base}?${p.toString()}`;
}

async function validateCouponForUser({ code, userId, productPrice }) {
  const coupon = await get('SELECT * FROM coupons WHERE code = ? AND is_active = 1', [String(code || '').toUpperCase()]);
  if (!coupon) return { ok: false, reason: 'Kode kupon tidak ditemukan/invalid.' };

  const now = new Date();
  if (coupon.starts_at && new Date(coupon.starts_at) > now) return { ok: false, reason: 'Kupon belum aktif.' };
  if (coupon.expires_at && new Date(coupon.expires_at) < now) return { ok: false, reason: 'Kupon sudah expired.' };
  if (Number(coupon.used_count) >= Number(coupon.total_quota)) return { ok: false, reason: 'Kuota kupon habis.' };

  const userUsage = await get('SELECT COUNT(*) as c FROM coupon_usages WHERE coupon_id = ? AND user_id = ?', [coupon.id, userId]);
  if (Number(userUsage?.c || 0) >= Number(coupon.max_usage_per_user || 1)) {
    return { ok: false, reason: 'Batas pemakaian kupon untuk akun kamu sudah habis.' };
  }

  let discount = 0;
  if (coupon.discount_type === 'percent') {
    discount = Math.floor((Number(productPrice) * Number(coupon.discount_value)) / 100);
  } else {
    discount = Number(coupon.discount_value);
  }
  discount = Math.max(0, Math.min(discount, Number(productPrice)));

  return { ok: true, coupon, discount, finalPrice: Number(productPrice) - discount };
}

async function createPakasirQris({ amount, orderId }) {
  if (!pakasirApiKey || !pakasirProject) {
    throw new Error('Pakasir belum dikonfigurasi (PAKASIR_PROJECT / PAKASIR_API_KEY).');
  }

  const res = await fetch(`${pakasirBaseUrl}/api/transactioncreate/qris`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      project: pakasirProject,
      order_id: orderId,
      amount,
      api_key: pakasirApiKey
    })
  });

  if (!res.ok) {
    throw new Error(`Gagal create transaksi Pakasir: HTTP ${res.status}`);
  }

  const data = await res.json();
  return data?.payment || null;
}

async function renderMainMenu(chatId, messageId, user) {
  const text = [
    `Halo ${user.first_name || 'kak'} 👋`,
    '',
    'Selamat datang di bot jual beli akun premium.',
    'Silakan pilih menu di bawah ini:',
    '- 🛍 Produk: pilih platform, paket durasi, lalu konfirmasi',
    '- 💰 Saldo: cek dan deposit saldo',
    '- 📜 Riwayat: lihat riwayat pembelian',
    '- 👤 Profile: lihat statistik singkat akun'
  ].join('\n');

  if (messageId) {
    return bot.editMessageText(text, {
      chat_id: chatId,
      message_id: messageId,
      reply_markup: mainMenuKeyboard()
    });
  }

  return bot.sendMessage(chatId, text, { reply_markup: mainMenuKeyboard() });
}

async function tryEdit(chatId, messageId, text, reply_markup) {
  return bot.editMessageText(text, {
    chat_id: chatId,
    message_id: messageId,
    reply_markup
  });
}

bot.onText(/\/start/, async (msg) => {
  try {
    const user = await upsertUser(msg.from);
    userStates.delete(msg.from.id);
    await renderMainMenu(msg.chat.id, null, user);
  } catch (err) {
    console.error(err);
    bot.sendMessage(msg.chat.id, 'Terjadi error saat membuka menu.');
  }
});

bot.onText(/\/menu/, async (msg) => {
  try {
    const user = await upsertUser(msg.from);
    userStates.delete(msg.from.id);
    await renderMainMenu(msg.chat.id, null, user);
  } catch (err) {
    console.error(err);
    bot.sendMessage(msg.chat.id, 'Gagal menampilkan menu.');
  }
});

bot.onText(/\/help/, async (msg) => {
  const text = [
    'Perintah yang tersedia:',
    '/start - buka menu utama',
    '/menu - tampilkan menu utama lagi',
    '/help - bantuan singkat'
  ].join('\n');
  await bot.sendMessage(msg.chat.id, text);
});

bot.on('callback_query', async (query) => {
  const chatId = query.message.chat.id;
  const messageId = query.message.message_id;
  const telegramId = query.from.id;
  const data = query.data;

  try {
    const user = await upsertUser(query.from);

    if (data === 'back_main') {
      userStates.delete(telegramId);
      await renderMainMenu(chatId, messageId, user);
    }

    if (data === 'menu_products') {
      const platforms = await all(
        `SELECT p.id, p.name as platform, p.category, COUNT(k.id) as total_packages
         FROM product_platforms p
         LEFT JOIN product_packages k ON k.platform_id = p.id
         WHERE p.is_active = 1 AND k.is_active = 1 AND k.stock > 0
         GROUP BY p.id, p.name, p.category
         ORDER BY p.name ASC`
      );

      const text = platforms.length
        ? [
            'Produk Premium 🛍',
            '',
            'Pilih platform terlebih dahulu, lalu pilih paket durasi.',
            'Contoh platform: Netflix, Spotify, YouTube, dll.'
          ].join('\n')
        : 'Saat ini belum ada produk aktif yang tersedia.';

      await tryEdit(chatId, messageId, text, platformsKeyboard(platforms));
    }

    if (data.startsWith('platform_')) {
      const platform = decodeURIComponent(data.replace('platform_', ''));
      const packages = await all(
        `SELECT k.*, p.name as platform
         FROM product_packages k
         JOIN product_platforms p ON p.id = k.platform_id
         WHERE p.name = ? AND p.is_active = 1 AND k.stock > 0 AND k.is_active = 1
         ORDER BY k.duration_months ASC, k.price ASC`,
        [platform]
      );

      const text = packages.length
        ? [
            `Platform: ${platform} 📦`,
            '',
            'Pilih paket durasi yang kamu inginkan:',
            '- 1 bulan / 2 bulan / 3 bulan, dst',
            'Setelah pilih paket, kamu akan lihat detail & konfirmasi pembelian.'
          ].join('\n')
        : `Paket untuk ${platform} sedang tidak tersedia.`;

      await tryEdit(chatId, messageId, text, packagesKeyboard(platform, packages));
    }

    if (data.startsWith('package_')) {
      const productId = Number(data.replace('package_', ''));
      const product = await get(
        `SELECT k.*, p.name as platform
         FROM product_packages k
         JOIN product_platforms p ON p.id = k.platform_id
         WHERE k.id = ?`,
        [productId]
      );

      if (!product || product.stock <= 0 || Number(product.is_active) !== 1) {
        await tryEdit(chatId, messageId, 'Paket tidak ditemukan atau sudah habis.', backKeyboard());
      } else {
        const text = [
          'Detail Paket 🧾',
          `Platform: ${product.platform}`,
          `Paket: ${product.duration_months} bulan`,
          `Harga: ${money(product.price)}`,
          `Stok: ${product.stock}`,
          '',
          `Deskripsi: ${product.description || '-'}`,
          `Peraturan: ${product.rules || '-'}`,
          '',
          'Jika setuju, klik Konfirmasi Beli.'
        ].join('\n');

        await tryEdit(chatId, messageId, text, productDetailKeyboard(product.id, product.platform, 0));
      }
    }

    if (data.startsWith('apply_coupon_')) {
      const productId = Number(data.replace('apply_coupon_', ''));
      userStates.set(telegramId, { mode: 'awaiting_coupon', productId, chatId, messageId });
      await bot.sendMessage(chatId, 'Kirim kode kupon kamu sekarang (contoh: PROMO10).');
    }

    if (data.startsWith('confirm_buy_')) {
      const parts = data.split('_');
      const productId = Number(parts[2] || 0);
      const couponId = Number(parts[3] || 0);
      const product = await get(
        `SELECT k.*, p.name as platform
         FROM product_packages k
         JOIN product_platforms p ON p.id = k.platform_id
         WHERE k.id = ?`,
        [productId]
      );
      const dbUser = await get('SELECT * FROM users WHERE telegram_id = ?', [telegramId]);

      if (!product || product.stock <= 0 || Number(product.is_active) !== 1) {
        await tryEdit(chatId, messageId, 'Paket sudah habis / tidak ditemukan.', backKeyboard());
      } else {
        let finalPrice = Number(product.price);
        let discountAmount = 0;
        let usedCoupon = null;

        if (couponId > 0) {
          const c = await get('SELECT * FROM coupons WHERE id = ? AND is_active = 1', [couponId]);
          if (c) {
            const validated = await validateCouponForUser({ code: c.code, userId: dbUser.id, productPrice: product.price });
            if (validated.ok) {
              finalPrice = validated.finalPrice;
              discountAmount = validated.discount;
              usedCoupon = validated.coupon;
            }
          }
        }

        if (dbUser.balance < finalPrice) {
          await tryEdit(
            chatId,
            messageId,
            `Saldo tidak cukup untuk membeli ${product.name}.\nHarga akhir: ${money(finalPrice)}\nSaldo kamu: ${money(dbUser.balance)}`,
            balanceKeyboard()
          );
          await bot.answerCallbackQuery(query.id);
          return;
        }

        await run('UPDATE users SET balance = balance - ? WHERE id = ?', [finalPrice, dbUser.id]);
        await run('UPDATE product_packages SET stock = stock - 1 WHERE id = ? AND stock > 0', [product.id]);
        const orderRes = await run(
          `INSERT INTO orders (user_id, product_id, product_name, price, status)
           VALUES (?, ?, ?, ?, 'paid_waiting_manual')`,
          [dbUser.id, product.id, product.name, finalPrice]
        );

        if (usedCoupon) {
          await run('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', [usedCoupon.id]);
          await run(
            'INSERT INTO coupon_usages (coupon_id, user_id, order_id, discount_amount) VALUES (?, ?, ?, ?)',
            [usedCoupon.id, dbUser.id, orderRes.lastID, discountAmount]
          );
        }

        const updatedUser = await get('SELECT * FROM users WHERE id = ?', [dbUser.id]);
        const okText = [
          '✅ Pembayaran order berhasil!',
          `Order ID: ${orderRes.lastID}`,
          `Produk: ${product.name}`,
          `Masa aktif: ${product.duration_months} bulan`,
          `Harga normal: ${money(product.price)}`,
          `Diskon: ${money(discountAmount)}`,
          `Harga akhir: ${money(finalPrice)}`,
          `Sisa saldo: ${money(updatedUser.balance)}`,
          '',
          'Status: menunggu admin cek stok & pengiriman akun.'
        ].join('\n');

        await notifyAdmins([
          '🛎 ORDER BARU',
          `Order ID: ${orderRes.lastID}`,
          `User: ${dbUser.first_name || '-'} (@${dbUser.username || '-'})`,
          `Telegram ID: ${dbUser.telegram_id}`,
          `Produk: ${product.name}`,
          `Harga: ${money(product.price)}`,
          'Silakan proses di panel admin: Delivered / Refund.'
        ].join('\n'));

        await tryEdit(chatId, messageId, okText, backKeyboard());
      }
    }

    if (data === 'menu_balance') {
      const fresh = await get('SELECT * FROM users WHERE telegram_id = ?', [telegramId]);
      const text = [
        'Menu Saldo 💰',
        `Saldo kamu saat ini: ${money(fresh.balance)}`,
        '',
        'Klik tombol Deposit untuk menambah saldo.'
      ].join('\n');

      await tryEdit(chatId, messageId, text, balanceKeyboard());
    }

    if (data === 'deposit_start') {
      userStates.set(telegramId, { mode: 'awaiting_deposit' });
      const text = ['Deposit Saldo ➕', 'Kirim nominal deposit dalam angka saja.', 'Contoh: 50000'].join('\n');
      await tryEdit(chatId, messageId, text, backKeyboard());
    }

    if (data === 'menu_history') {
      const dbUser = await get('SELECT * FROM users WHERE telegram_id = ?', [telegramId]);
      const rows = await all(
        'SELECT product_name, price, created_at FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 10',
        [dbUser.id]
      );

      const text = rows.length
        ? ['Riwayat Pembelian 📜', '', ...rows.map((r, i) => `${i + 1}. ${r.product_name} - ${money(r.price)} (${r.created_at})`)].join('\n')
        : 'Belum ada riwayat pembelian.';

      await tryEdit(chatId, messageId, text, backKeyboard());
    }

    if (data === 'menu_profile') {
      const dbUser = await get('SELECT * FROM users WHERE telegram_id = ?', [telegramId]);
      const orderStats = await get(
        'SELECT COUNT(*) as total_orders, COALESCE(SUM(price),0) as total_spent FROM orders WHERE user_id = ?',
        [dbUser.id]
      );
      const depositStats = await get('SELECT COALESCE(SUM(amount),0) as total_deposit FROM deposits WHERE user_id = ?', [dbUser.id]);

      const text = [
        'Profile 👤',
        `Nama: ${dbUser.first_name || '-'}`,
        `Username: ${dbUser.username ? '@' + dbUser.username : '-'}`,
        `Saldo saat ini: ${money(dbUser.balance)}`,
        `Total transaksi: ${orderStats.total_orders || 0}`,
        `Total belanja: ${money(orderStats.total_spent || 0)}`,
        `Total deposit: ${money(depositStats.total_deposit || 0)}`
      ].join('\n');

      await tryEdit(chatId, messageId, text, backKeyboard());
    }

    await bot.answerCallbackQuery(query.id);
  } catch (err) {
    console.error(err);
    await bot.answerCallbackQuery(query.id, { text: 'Terjadi error', show_alert: false });
  }
});

bot.on('message', async (msg) => {
  if (!msg.text || msg.text.startsWith('/')) return;

  const state = userStates.get(msg.from.id);

  if (state && state.mode === 'awaiting_coupon') {
    const code = String(msg.text || '').trim().toUpperCase();
    const dbUser = await get('SELECT * FROM users WHERE telegram_id = ?', [msg.from.id]);
    const product = await get(
      `SELECT k.*, p.name as platform
       FROM product_packages k
       JOIN product_platforms p ON p.id = k.platform_id
       WHERE k.id = ?`,
      [state.productId]
    );

    if (!dbUser || !product) {
      userStates.delete(msg.from.id);
      await bot.sendMessage(msg.chat.id, 'Produk tidak ditemukan, silakan pilih ulang dari menu Produk.');
      return;
    }

    const checked = await validateCouponForUser({ code, userId: dbUser.id, productPrice: product.price });
    userStates.delete(msg.from.id);

    if (!checked.ok) {
      await bot.sendMessage(msg.chat.id, `Kupon gagal: ${checked.reason}`);
      return;
    }

    const text = [
      '✅ Kupon valid!',
      `Kode: ${checked.coupon.code}`,
      `Diskon: ${money(checked.discount)}`,
      `Harga akhir: ${money(checked.finalPrice)}`,
      '',
      'Silakan klik Konfirmasi Beli pada detail paket.'
    ].join('\n');

    await tryEdit(state.chatId, state.messageId, [
      'Detail Paket 🧾',
      `Platform: ${product.platform}`,
      `Paket: ${product.duration_months} bulan`,
      `Harga normal: ${money(product.price)}`,
      `Diskon kupon (${checked.coupon.code}): ${money(checked.discount)}`,
      `Harga akhir: ${money(checked.finalPrice)}`,
      `Stok: ${product.stock}`,
      '',
      `Deskripsi: ${product.description || '-'}`,
      `Peraturan: ${product.rules || '-'}`,
      '',
      'Jika setuju, klik Konfirmasi Beli.'
    ].join('\n'), productDetailKeyboard(product.id, product.platform, checked.coupon.id));

    await bot.sendMessage(msg.chat.id, text);
    return;
  }

  const rawAmount = Number(msg.text.replace(/[^0-9]/g, ''));
  if ((!state || state.mode !== 'awaiting_deposit') && rawAmount > 0) {
    return bot.sendMessage(
      msg.chat.id,
      'Kamu belum masuk mode deposit. Ketik /menu lalu pilih 💰 Saldo -> ➕ Deposit dulu ya.'
    );
  }

  if (!state || state.mode !== 'awaiting_deposit') return;

  const amount = rawAmount;
  if (!amount || amount <= 0) {
    return bot.sendMessage(msg.chat.id, 'Nominal tidak valid. Kirim angka positif, contoh: 50000');
  }

  try {
    const dbUser = await get('SELECT * FROM users WHERE telegram_id = ?', [msg.from.id]);
    const orderId = makeOrderId(dbUser.id);

    await run(
      'INSERT INTO deposits (user_id, amount, status, order_id) VALUES (?, ?, ?, ?)',
      [dbUser.id, amount, 'pending', orderId]
    );
    userStates.delete(msg.from.id);

    let payment = null;
    try {
      payment = await createPakasirQris({ amount, orderId });
    } catch (e) {
      const payUrl = makePakasirPayUrl({ project: pakasirProject, amount, orderId });
      await bot.sendMessage(
        msg.chat.id,
        [
          `Invoice deposit dibuat: ${orderId}`,
          `Nominal: ${money(amount)}`,
          '',
          'QR otomatis gagal dibuat, gunakan link pembayaran berikut:',
          payUrl,
          '',
          'Setelah pembayaran sukses, saldo akan otomatis masuk.'
        ].join('\n'),
        { reply_markup: mainMenuKeyboard() }
      );
      return;
    }

    const qrisString = payment?.payment_number;
    if (!qrisString) {
      const payUrl = makePakasirPayUrl({ project: pakasirProject, amount, orderId });
      await bot.sendMessage(
        msg.chat.id,
        [
          `Invoice deposit dibuat: ${orderId}`,
          `Nominal: ${money(amount)}`,
          '',
          'QR tidak tersedia, gunakan link pembayaran berikut:',
          payUrl
        ].join('\n'),
        { reply_markup: mainMenuKeyboard() }
      );
      return;
    }

    const qrBuffer = await QRCode.toBuffer(qrisString, { width: 700, margin: 1 });
    await bot.sendPhoto(msg.chat.id, qrBuffer, {
      caption: [
        'QRIS Deposit',
        `Order ID: ${orderId}`,
        `Nominal: ${money(amount)}`,
        `Total bayar: ${money(payment.total_payment || amount)}`,
        `Expired: ${formatDateTime(payment.expired_at)}`,
        '',
        'Silakan scan QR ini. Saldo akan otomatis masuk setelah pembayaran sukses.'
      ].join('\n'),
      reply_markup: mainMenuKeyboard(),
    });
  } catch (err) {
    console.error(err);
    bot.sendMessage(msg.chat.id, 'Gagal memproses deposit, coba lagi.');
  }
});

(async () => {
  await initDb();

  await bot.setMyCommands([
    { command: 'start', description: 'Buka menu utama' },
    { command: 'menu', description: 'Tampilkan menu utama lagi' },
    { command: 'help', description: 'Bantuan penggunaan bot' }
  ]);

  startAdminApp({
    onDepositCompleted: async ({ telegramId, amount, orderId, paymentMethod, completedAt }) => {
      if (!telegramId) return;
      await bot.sendMessage(
        telegramId,
        [
          '✅ Pembayaran berhasil diterima',
          `Order ID: ${orderId}`,
          `Nominal: ${money(amount)}`,
          `Metode: ${paymentMethod || '-'}`,
          `Waktu: ${formatDateTime(completedAt)}`,
          '',
          'Saldo kamu sudah otomatis ditambahkan. Silakan cek di menu Saldo.'
        ].join('\n')
      );
    },
    onManualBalanceAdded: async ({ telegramId, amount, balance }) => {
      if (!telegramId) return;
      await bot.sendMessage(
        telegramId,
        [
          '🎁 Anda mendapatkan saldo dari admin',
          `Jumlah: ${money(amount)}`,
          `Saldo saat ini: ${money(balance)}`
        ].join('\n')
      );
    },
    onOrderStatusChanged: async ({ telegramId, status, order }) => {
      if (!telegramId) return;
      if (status === 'delivered') {
        await bot.sendMessage(
          telegramId,
          [
            '✅ Pesanan kamu sudah diproses admin',
            `Order ID: ${order.id}`,
            `Produk: ${order.product_name}`,
            'Akun/detail akses sudah/akan dikirim oleh admin.'
          ].join('\n')
        );
      } else if (status === 'refunded') {
        await bot.sendMessage(
          telegramId,
          [
            '↩️ Pesanan direfund',
            `Order ID: ${order.id}`,
            `Nominal refund: ${money(order.price)}`,
            'Saldo sudah dikembalikan ke akun kamu.'
          ].join('\n')
        );
      }
    }
  });
  console.log('Telegram Shop Bot berjalan...');
})();
