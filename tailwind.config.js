/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // ANIKA brand red, from the logo.
        brand: { DEFAULT: '#b53029', dark: '#8f231d', light: '#e2725b', soft: '#f6e4e1' },
        // Warm timber accent. `wood.dark` is the one to use for small text on cream.
        wood: { DEFAULT: '#a1682f', dark: '#80501f', light: '#d9b98f' },
        ink: { DEFAULT: '#1c1917', soft: '#44403c', muted: '#6b6560' },
        cream: '#fbf8f3',
        sand: { DEFAULT: '#f1e9de', deep: '#e6dacb' },
      },
      fontFamily: {
        // Latin first; Ethiopic glyphs fall through to the Noto faces automatically.
        display: ['"Cormorant Garamond"', '"Noto Serif Ethiopic"', 'Georgia', 'serif'],
        sans: ['Inter', '"Noto Sans Ethiopic"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      maxWidth: { site: '1360px' },
      // One small radius for every button, chip and control: crisp, rectangular.
      borderRadius: { ui: '3px' },
      boxShadow: {
        card: '0 1px 2px rgba(28,25,23,.04), 0 12px 32px -16px rgba(28,25,23,.18)',
        lift: '0 2px 4px rgba(28,25,23,.05), 0 24px 48px -20px rgba(28,25,23,.28)',
      },
      transitionTimingFunction: { soft: 'cubic-bezier(.2,.7,.2,1)' },
      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'none' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'slow-zoom': { from: { transform: 'scale(1.06)' }, to: { transform: 'scale(1)' } },
        progress: { from: { transform: 'scaleX(0)' }, to: { transform: 'scaleX(1)' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        'fade-up': 'fade-up .7s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fade-in .4s ease both',
        'slow-zoom': 'slow-zoom 7s cubic-bezier(.2,.7,.2,1) both',
      },
    },
  },
  plugins: [],
}
