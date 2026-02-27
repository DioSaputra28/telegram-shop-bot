module.exports = {
  apps: [
    {
      name: 'telegram-shop-bot',
      cwd: '/root/.openclaw/workspace/telegram-shop-bot',
      script: 'src/index.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production'
      }
    },
    {
      name: 'telegram-shop-panel',
      cwd: '/root/.openclaw/workspace/telegram-shop-bot/panel',
      script: '.output/server/index.mjs',
      interpreter: 'node',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
        NITRO_PORT: 3010,
        PANEL_API_BASE: 'http://127.0.0.1:3001'
      }
    }
  ]
};
