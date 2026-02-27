function mainMenuKeyboard() {
  return {
    inline_keyboard: [
      [{ text: '🛍 Produk', callback_data: 'menu_products' }],
      [{ text: '💰 Saldo', callback_data: 'menu_balance' }],
      [{ text: '📜 Riwayat', callback_data: 'menu_history' }],
      [{ text: '👤 Profile', callback_data: 'menu_profile' }]
    ]
  };
}

function platformsKeyboard(platforms) {
  const rows = platforms.map((p) => ([
    { text: `📦 ${p.platform}`, callback_data: `platform_${encodeURIComponent(p.platform)}` }
  ]));
  rows.push([{ text: '⬅️ Kembali', callback_data: 'back_main' }]);
  return { inline_keyboard: rows };
}

function packagesKeyboard(platform, packages) {
  const rows = packages.map((p) => ([
    {
      text: `${p.duration_months} bulan • Rp${Number(p.price).toLocaleString('id-ID')} • stok ${p.stock}`,
      callback_data: `package_${p.id}`
    }
  ]));
  rows.push([{ text: '⬅️ Kembali Platform', callback_data: 'menu_products' }]);
  return { inline_keyboard: rows };
}

function productDetailKeyboard(productId, platform, couponId = 0) {
  return {
    inline_keyboard: [
      [{ text: '🎟 Pakai Kupon', callback_data: `apply_coupon_${productId}` }],
      [{ text: '✅ Konfirmasi Beli', callback_data: `confirm_buy_${productId}_${couponId || 0}` }],
      [{ text: '⬅️ Kembali Paket', callback_data: `platform_${encodeURIComponent(platform)}` }],
      [{ text: '🏠 Menu Utama', callback_data: 'back_main' }]
    ]
  };
}

function balanceKeyboard() {
  return {
    inline_keyboard: [
      [{ text: '➕ Deposit', callback_data: 'deposit_start' }],
      [{ text: '⬅️ Kembali', callback_data: 'back_main' }]
    ]
  };
}

function backKeyboard() {
  return {
    inline_keyboard: [[{ text: '⬅️ Kembali ke Menu', callback_data: 'back_main' }]]
  };
}

module.exports = {
  mainMenuKeyboard,
  platformsKeyboard,
  packagesKeyboard,
  productDetailKeyboard,
  balanceKeyboard,
  backKeyboard,
};
