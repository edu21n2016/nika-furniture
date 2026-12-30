// Colours that change between light and dark; the values are in src/index.css.
const themed = (name) => `rgb(var(--${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // ANIKA red, sampled from the logo. Main actions and small accents only.
        brand: { DEFAULT: '#a92b2c', dark: '#861f21', soft: themed('brand-soft') },
        // The red as text and thin lines: lighter on dark.
        accent: themed('accent'),
        ink: { DEFAULT: themed('ink'), soft: themed('ink-soft'), muted: themed('ink-muted') },
        page: themed('page'),
        // Panels, fields and buttons that sit on the page.
        card: themed('card'),
        // Always dark: shades on photos.
        night: '#161616',
        // The one neutral grey: panels, and `deep` behind photos while they load.
        mist: { DEFAULT: themed('mist'), deep: themed('mist-deep') },
      },
      fontFamily: {
        // Language button only; see the @font-face in index.css.
        label: ['"Archivo Variable"', '"Amharic Label"', 'sans-serif'],
        // Latin first; Ethiopic glyphs fall through to Noto automatically.
        sans: ['"Archivo Variable"', '"Noto Sans Ethiopic Variable"', '"Archivo Stand-in"', 'system-ui', 'sans-serif'],
      },
      maxWidth: { site: '1720px' },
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
  plugins: [
    // A phone turned sideways: very little height.
    ({ addVariant }) => addVariant('flat', '@media (orientation: landscape) and (max-height: 520px) and (max-width: 1023px)'),
  ],
}
