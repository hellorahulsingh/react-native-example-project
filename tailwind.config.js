/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#0a7ea4',
        success: '#22c55e',
        surface: {
          light: '#f4f7f9',
          dark: '#1c2226',
        },
      },
      borderRadius: {
        card: '16px',
      },
    },
  },
  plugins: [],
};
