/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], display: ['Poppins', 'Inter', 'sans-serif'] },
      colors: {
        brand: { 50: '#fff4ed', 100: '#ffe6d4', 200: '#ffc9a8', 300: '#ffa270', 400: '#ff7435', 500: '#fc5a12', 600: '#ed4008', 700: '#c42d09', 800: '#9c2710', 900: '#7e2310' },
        leaf: { 50: '#f0fdf4', 100: '#dcfce7', 500: '#22c55e', 600: '#16a34a', 700: '#15803d' },
      },
    },
  },
  plugins: [],
};
