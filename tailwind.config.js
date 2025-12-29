const defaultTheme = require('tailwindcss/defaultTheme');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./views/**/*.ejs" // EJS files ko scan karega
  ],
  theme: {
    extend: {
      fontFamily: {
        // 'Inter' font ko 'sans' stack mein add kar rahe hain
        sans: ['Inter', ...defaultTheme.fontFamily.sans],
      },
    },
  },
  plugins: [],
}