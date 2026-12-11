/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f5fa',
          100: '#e1ecf4',
          200: '#c3d9e9',
          300: '#a5c6de',
          400: '#689fc7',
          500: '#2b78b0',
          600: '#276c9e',
          700: '#205a84',
          800: '#1a486a',
          900: '#153a56',
          950: '#0e273a',
        },
        civic: {
          green: '#059669', // Tailwind emerald-600 for better contrast
          amber: '#d97706', // amber-600
          rose: '#e11d48',  // rose-600
          purple: '#7c3aed',// violet-600
        }
      },
      fontFamily: {
        sans: ['Inter', 'Roboto', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
