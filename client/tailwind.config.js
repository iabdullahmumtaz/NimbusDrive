/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cloud: { 50: '#f0f7ff', 100: '#e0effe', 800: '#1e3a5f', 900: '#0f2744' },
        brand: { DEFAULT: '#3b82f6', light: '#60a5fa' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
