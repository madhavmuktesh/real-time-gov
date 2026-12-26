/** @type {import('tailwindcss').Config} */

// No custom animations: a government service should feel steady and calm.
// "Civic Register" palette — forest & crop green on paper, ink and brass.
// Tailwind's default slate/emerald/amber/sky/rose are remapped to warm,
// print-like tones so every existing utility follows the classic theme.
const forest = {
  50: '#eef4ef',
  100: '#d7e6da',
  200: '#b0ccb6',
  300: '#82ac8b',
  400: '#548b61',
  500: '#367045',
  600: '#285b37',
  700: '#1f482c',
  800: '#1a3b25',
  900: '#14301f',
  950: '#0b1d12',
};
const crop = {
  50: '#f6f9ea',
  100: '#e9f1cb',
  200: '#d4e29c',
  300: '#b8cf65',
  400: '#9cb93d',
  500: '#7d9d27',
  600: '#62801d',
  700: '#4b621a',
  800: '#3d4f19',
  900: '#334318',
};
const ink = {
  50: '#f7f5ef',
  100: '#eeebe2',
  200: '#dedad0',
  300: '#c6c1b5',
  400: '#9a958a',
  500: '#757166',
  600: '#5a574e',
  700: '#45433c',
  800: '#2e2d28',
  900: '#1d1d19',
  950: '#121210',
};
const brass = {
  50: '#fbf6ea',
  100: '#f4e8c8',
  200: '#e8d193',
  300: '#d9b55e',
  400: '#c79c3c',
  500: '#b0832b',
  600: '#916623',
  700: '#734f1f',
  800: '#5f411e',
  900: '#50371d',
};
const steel = {
  50: '#f1f4f6',
  100: '#dfe6eb',
  200: '#c0cdd7',
  300: '#97acbc',
  400: '#6d889d',
  500: '#516d83',
  600: '#41586b',
  700: '#364858',
  800: '#2f3d4a',
  900: '#29343f',
};
const vermilion = {
  50: '#fbf1ef',
  100: '#f6dfda',
  200: '#ecbdb3',
  300: '#de9283',
  400: '#cc6552',
  500: '#b4473a',
  600: '#9a372d',
  700: '#802d27',
  800: '#6a2925',
  900: '#592623',
};

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Public Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['Fraunces', 'Georgia', 'Cambria', 'serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        brand: forest,
        forest,
        accent: crop,
        crop,
        ink,
        brass,
        steel,
        vermilion,
        paper: { 50: '#fdfbf6', 100: '#f8f4e9', 200: '#f1ead7', 300: '#e6dbbf', 400: '#d6c69d' },
        // Remapped defaults → warm print tones
        slate: ink,
        emerald: forest,
        green: forest,
        teal: crop,
        amber: brass,
        yellow: brass,
        orange: brass,
        sky: steel,
        blue: steel,
        indigo: forest,
        violet: forest,
        rose: vermilion,
        red: vermilion,
        pink: vermilion,
        fuchsia: vermilion,
        cyan: crop,
        saffron: '#e8913a',
        indiagreen: '#1f6b2a',
      },
      backgroundImage: {
        // Solid, not gradient — kept as names so existing classes keep working
        'brand-gradient': 'linear-gradient(0deg, #1f482c, #1f482c)',
        'text-gradient': 'linear-gradient(0deg, #1f482c, #1f482c)',
        tricolour: 'linear-gradient(90deg, #e8913a 0 33.3%, #fdfbf6 33.3% 66.6%, #1f6b2a 66.6% 100%)',
      },
      boxShadow: {
        // Crisp, print-like shadows instead of soft glows
        card: '0 1px 0 rgba(29,29,25,.06), 0 0 0 1px rgba(29,29,25,.04)',
        'card-hover': '0 2px 0 rgba(29,29,25,.08), 0 10px 24px -16px rgba(29,29,25,.35)',
        glow: '0 2px 0 0 #14301f',
        'glow-teal': '0 2px 0 0 #3d4f19',
        press: 'inset 0 2px 0 rgba(0,0,0,.12)',
        ledger: '4px 4px 0 0 #1f482c',
      },
      borderRadius: {
        xl: '0.625rem',
        '2xl': '0.875rem',
        '3xl': '1.125rem',
      },
    },
  },
  plugins: [],
};
