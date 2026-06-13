/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        surface: {
          light: '#F8F9FC',
          dark: '#0D0F14',
        },
        card: {
          light: '#FFFFFF',
          dark: '#13151C',
        },
        column: {
          dark: '#13151C',
        },
      },
      backgroundImage: {
        'cta-gradient': 'linear-gradient(135deg, #6366F1, #8B5CF6)',
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)',
        'card-dark': '0 1px 3px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.04)',
        'add-card-hover': '0 0 12px rgba(99, 102, 241, 0.35)',
      },
      borderRadius: {
        card: '10px',
        input: '8px',
        badge: '6px',
      },
      transitionDuration: {
        theme: '150ms',
      },
    },
  },
  plugins: [],
};
