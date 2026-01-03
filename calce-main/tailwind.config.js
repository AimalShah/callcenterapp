/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'kp-green': '#166534', // Tailwind green-800
        'kp-gold': '#ca8a04', // Tailwind yellow-600
        'kp-light': '#F9FAFB', // Tailwind gray-50
        'neon-cyan': '#00f3ff', // Keeping for legacy reference until fully scrubbed
        'neon-lime': '#ccff00',
        'glass-white': 'rgba(255, 255, 255, 0.1)',
        'antigravity-dark': '#0a0b1e',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      backdropBlur: {
        'xs': '2px',
      }
    },
  },
  plugins: [],
}
