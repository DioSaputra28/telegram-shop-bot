module.exports = {
  darkMode: 'class',
  content: [
    './app.vue',
    './pages/**/*.vue',
    './components/**/*.{vue,js,ts}',
    './composables/**/*.{js,ts}',
    './middleware/**/*.{js,ts}',
    './plugins/**/*.{js,ts}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#135bec',
        'primary-content': '#ffffff',
        'primary-dark': '#0b3fa8',
        'primary-light': '#ebf1fd',
        'background-light': '#f6f6f8',
        'background-dark': '#101622',
        'surface-light': '#ffffff',
        'surface-dark': '#1a2234',
        'text-main': '#0d121b',
        'text-sub': '#4c669a',
        success: '#07883b',
        danger: '#e73908',
        'border-light': '#e7ebf3',
        'border-dark': '#2a3447',
      },
      fontFamily: {
        display: ['Public Sans', 'sans-serif'],
        body: ['Public Sans', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.5rem',
        sm: '0.25rem',
        md: '0.375rem',
        lg: '0.5rem',
        xl: '0.75rem',
        '2xl': '1rem',
        full: '9999px',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/container-queries'),
  ],
}
