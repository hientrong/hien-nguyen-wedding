import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF8F5',
        paper: '#F3EEE6',
        champagne: {
          DEFAULT: '#C5A059',
          light: '#DFC58C',
          dark: '#A47E3B',
          muted: '#E8D9B8',
        },
        mocha: {
          DEFAULT: '#8C7A6B',
          light: '#B3A497',
          border: '#E5E0D8',
        },
        charcoal: {
          DEFAULT: '#2C2623',
          soft: '#4A413C',
        },
      },
      fontFamily: {
        script: ['"Great Vibes"', '"Corinthia"', 'cursive'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 20px 50px -18px rgba(44, 38, 35, 0.10)',
        card: '0 10px 32px -12px rgba(140, 122, 107, 0.16)',
        gold: '0 10px 28px -10px rgba(197, 160, 89, 0.35)',
      },
      keyframes: {
        'spin-slow': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        'beam-flow': {
          '0%': { strokeDashoffset: '1000' },
          '100%': { strokeDashoffset: '0' },
        },
        'beam-flow-reverse': {
          '0%': { strokeDashoffset: '0' },
          '100%': { strokeDashoffset: '1000' },
        },
        'soft-pulse': {
          '0%, 100%': { opacity: '0.65', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.18)' },
        },
      },
      animation: {
        'spin-slow': 'spin-slow 8s linear infinite',
        'beam-flow': 'beam-flow 8s linear infinite',
        'beam-flow-slow': 'beam-flow 12s linear infinite',
        'beam-flow-reverse': 'beam-flow-reverse 10s linear infinite',
        'soft-pulse': 'soft-pulse 2.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
