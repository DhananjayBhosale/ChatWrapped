/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './App.tsx', './components/**/*.tsx', './utils/**/*.ts'],
  theme: {
    extend: {
      // Phone browsers show less height than the screen (their own bars): slides get more compact.
      screens: { short: { raw: '(max-height: 760px)' }, tiny: { raw: '(max-height: 660px)' } },
      colors: {
        ink: '#141414',
        cream: '#f6f1e7',
        tomato: '#ff5a36',
        sun: '#ffd84d',
        cobalt: '#2f5bff',
        mint: '#2ee6a6',
        lilac: '#b9a2ff',
        bubble: '#ff8ac0',
        forest: '#0f7a55',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['Onest', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
