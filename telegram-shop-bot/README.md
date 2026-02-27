Telegram Shop Bot (Node.js + SQLite)

Fitur:
- /start menampilkan menu tombol: Produk, Saldo, Riwayat, Profile
- Produk: list produk + pembelian
- Saldo: cek saldo + deposit nominal (status pending, menunggu approval admin)
- Riwayat: 10 pembelian terakhir
- Profile: statistik singkat user
- Web Admin (Tailwind CDN): login, dashboard, kelola produk, kelola users/admin-users
- Admin user (telegram_id) menerima notifikasi order baru
- Order manual flow: delivered / refund dari dashboard admin
- Admin bisa tambah saldo user dari web, user dapat notifikasi otomatis
- Sistem kupon: create manual/auto code, diskon, quota total, max usage per user, durasi aktif, tracking usage

Setup:
1. cd telegram-shop-bot
2. cp .env.example .env
3. isi BOT_TOKEN di .env
4. set ADMIN_USER
5. generate hash password admin:
   - `node src/hash-password.js "password_admin_kuat"`
   - copy hasil ke `ADMIN_PASS_HASH` di `.env`
6. npm install
7. Jalankan dengan PM2 (recommended):
   - `pm2 start ecosystem.config.js`
   - `pm2 save`
   - `pm2 startup systemd -u root --hp /root`

   Atau mode biasa:
   - `npm start`

Akses web admin:
- Legacy admin (EJS): http://localhost:3001/admin
- Nuxt panel baru: http://localhost:3010/panel/
- Public via reverse proxy: https://bot.diosaputra.site/panel/

Integrasi Pakasir (sandbox/production):
- Isi `.env`: `PAKASIR_PROJECT`, `PAKASIR_API_KEY`, `PAKASIR_BASE_URL`, `PAKASIR_QRIS_ONLY`
- Bot deposit akan membuat QRIS langsung (image QR) via API Pakasir
- Jika API QR gagal, bot fallback ke payment URL otomatis
- Set webhook URL di dashboard Pakasir ke:
  - `https://bot.diosaputra.site/webhook/pakasir`
- Saat webhook status `completed` dan verifikasi valid, saldo user ditambah otomatis

Catatan:
- Database SQLite tersimpan di `shop.db`
- Katalog produk sekarang relasional:
  - `product_platforms` (Netflix/Spotify/YouTube)
  - `product_packages` (durasi, harga, stok, aturan)
- Admin panel bisa kelola platform + paket
- Admin security: password hash bcrypt, login rate limit, security headers (helmet), CSRF token basic
