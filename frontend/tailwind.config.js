/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        lightblue: '#cfefff',
        lightgreen: '#d4f9e2',
        lightpink: '#ffe4f0',
        lightred: '#f8d7da',
        velvet: '#673147',
      },
    },
  },
  plugins: [],
}