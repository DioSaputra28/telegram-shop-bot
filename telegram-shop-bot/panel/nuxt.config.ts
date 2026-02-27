export default defineNuxtConfig({
  devtools: { enabled: false },
  css: ['~/assets/css/tailwind.css', '~/assets/css/main.css'],
  modules: ['@nuxtjs/tailwindcss'],
  components: [{ path: '~/components', pathPrefix: false }],
  tailwindcss: {
    cssPath: '~/assets/css/tailwind.css',
    configPath: 'tailwind.config.cjs',
    viewer: false
  },
  app: {
    baseURL: '/panel/',
    head: {
      title: 'ProApps Admin Panel',
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Public+Sans:wght@300;400;500;600;700;800&display=swap' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap' }
      ]
    }
  },
  runtimeConfig: {
    public: {
      apiBase: process.env.PANEL_API_BASE || 'http://127.0.0.1:3001',
      enableStyleguide: false
    }
  }
})
