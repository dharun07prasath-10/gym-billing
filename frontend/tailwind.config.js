/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gym: {
          dark: '#0a0a0a',
          card: '#141414',
          border: '#262626',
          muted: '#888888',
          red: '#dc2626',
          'red-dark': '#991b1b',
          'red-light': '#ef4444',
          accent: '#b91c1c'
        }
      }
    },
  },
  plugins: [],
}

