/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // ANIKA red, sampled from the logo. Main actions and small accents only.
        brand: { DEFAULT: '#a92b2c', dark: '#861f21', soft: '#f8ebeb' },
        ink: { DEFAULT: '#161616', soft: '#3b3b3b', muted: '#666666' },
        // The one neutral grey: panels, and `deep` behind photos while they load.
        mist: { DEFAULT: '#f4f4f4', deep: '#e6e6e6' },
      },
      fontFamily: {
        // Language button only; see the @font-face in index.css.
        label: ['"Archivo Variable"', '"Amharic Label"', 'sans-serif'],
        // Latin first; Ethiopic glyphs fall through to Noto automatically.
        sans: ['"Archivo Variable"', '"Noto Sans Ethiopic Variable"', 'system-ui', 'sans-serif'],
      },
      maxWidth: { site: '1360px' },
      // Corners are square like the logo, softened just enough to look clean on screen.
      borderRadius: { ui: '2px' },
      boxShadow: { lift: '0 12px 32px -12px rgba(22,22,22,.28)' },
      transitionTimingFunction: { soft: 'cubic-bezier(.2,.7,.2,1)' },
      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'none' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
      },
      animation: {
        'fade-up': 'fade-up .5s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fade-in .3s ease both',
      },
    },
  },
  plugins: [],
}
