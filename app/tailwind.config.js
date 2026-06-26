/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#1B2D4F',
        'navy-deep': '#0d1b33',
        gold: '#C8A84B',
        canvas: '#EEF1F8',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      keyframes: {
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          from: { opacity: '0', transform: 'translateX(-6px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        dropIn: {
          from: { opacity: '0', transform: 'translateY(-6px) scale(0.97)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        pulse: {
          '0%,100%': { boxShadow: '0 0 0 0 rgba(200,168,75,0.4)' },
          '50%': { boxShadow: '0 0 0 6px rgba(200,168,75,0)' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.2s ease',
        slideIn: 'slideIn 0.2s ease',
        dropIn: 'dropIn 0.15s ease',
        'pulse-gold': 'pulse 2s infinite',
      },
    },
  },
  plugins: [],
}
