/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2563EB',
          hover: '#1D4ED8',
          dark: '#3B82F6',
          darkHover: '#60A5FA',
        },
        ai: {
          DEFAULT: '#06B6D4',
          dark: '#22D3EE',
        },
        intelligence: {
          DEFAULT: '#7C3AED',
        },
        success: {
          DEFAULT: '#16A34A',
          dark: '#22C55E',
        },
        warning: {
          DEFAULT: '#D97706',
          dark: '#F59E0B',
        },
        error: {
          DEFAULT: '#DC2626',
          dark: '#F87171',
        },
        background: {
          light: '#F8FAFC',
          dark: '#0B1120',
        },
        surface: {
          light: '#FFFFFF',
          dark: '#111827',
          elevatedDark: '#1E293B',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
