/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './App.tsx', './components/**/*.tsx', './utils/**/*.ts'],
  theme: {
    extend: {
      // Phone browsers show less height than the screen (their own bars): slides get more compact.
      screens: { short: { raw: '(max-height: 760px)' }, tiny: { raw: '(max-height: 660px)' } },
      // The whole palette. See docs/design.md.
      colors: {
        paper: '#fbf7f0',
        surface: '#ffffff',
        ink: '#2b2a33',
        muted: '#5c5a62',
        line: '#e4ddd1',
        chip: '#eee7dc',
        canvas: '#e8e2d8',
        // Pastel blocks: tiles, slides and table rows. Text on them is always ink.
        peach: '#f6c9b4',
        mint: '#bfe3d0',
        butter: '#f7e3a1',
        lilac: '#d9cdf3',
        sky: '#c4dcf5',
        accent: { DEFAULT: '#ff5a36', ink: '#c2361a' },
      },
      fontFamily: {
        sans: ['Onest', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      fontSize: {
        label: ['0.875rem', { lineHeight: '1.35', fontWeight: '500' }],
        body: ['1.0625rem', { lineHeight: '1.55' }],
        section: ['1.75rem', { lineHeight: '1.15', letterSpacing: '-0.02em', fontWeight: '600' }],
        title: ['clamp(2.5rem, 7vw, 4.5rem)', { lineHeight: '1.02', letterSpacing: '-0.035em', fontWeight: '600' }],
        hero: ['clamp(3.5rem, 22cqw, 8.5rem)', { lineHeight: '0.95', letterSpacing: '-0.045em', fontWeight: '600' }],
      },
      borderRadius: { control: '12px', card: '16px', tile: '28px' },
    },
  },
  plugins: [],
};
