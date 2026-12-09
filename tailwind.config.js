/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './App.tsx', './components/**/*.tsx', './utils/**/*.ts'],
  theme: {
    extend: {
      // Phone browsers show less height than the screen (their own bars): slides get more compact.
      screens: { short: { raw: '(max-height: 760px)' }, tiny: { raw: '(max-height: 660px)' } },
      // Soft pastels. Text is always ink; each pastel has a darker accent in components/story/slides.tsx.
      colors: {
        ink: '#2f2a33',
        cream: '#f7f3ec',
        peach: '#fbe4d8',
        butter: '#f8eec8',
        mint: '#d9efe3',
        sky: '#dbe7f6',
        lilac: '#e7dff5',
        blush: '#f6dde7',
        rose: '#c9607f',
      },
      fontFamily: {
        sans: ['Onest', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
