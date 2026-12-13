/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Outfit', 'Space Grotesk', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        brand: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
        },
        poppy: {
          pink: '#f43f5e',
          fuchsia: '#d946ef',
          violet: '#7c3aed',
          indigo: '#4f46e5',
          cyan: '#06b6d4',
          lime: '#84cc16',
          amber: '#f59e0b',
        }
      },
      boxShadow: {
        'glow-violet': '0 10px 25px -5px rgba(124, 58, 237, 0.25)',
        'glow-fuchsia': '0 10px 25px -5px rgba(217, 70, 239, 0.25)',
        'glow-cyan': '0 10px 25px -5px rgba(6, 182, 212, 0.25)',
      }
    },
  },
  plugins: [],
}
