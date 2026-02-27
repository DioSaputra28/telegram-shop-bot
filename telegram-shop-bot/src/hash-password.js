const bcrypt = require('bcryptjs');

const plain = process.argv[2];
if (!plain) {
  console.error('Usage: node src/hash-password.js "your-strong-password"');
  process.exit(1);
}

(async () => {
  const hash = await bcrypt.hash(plain, 12);
  console.log(hash);
})();
