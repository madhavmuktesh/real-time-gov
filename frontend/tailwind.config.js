/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // Trustworthy civic blue
        brand: {
          50: '#eef4ff',
          100: '#dce7fe',
          200: '#bed2fd',
          300: '#90b3fb',
          400: '#5b8bf7',
          500: '#3567f0',
          600: '#1f4fe0',
          700: '#1a3fc4',
          800: '#1b369e',
          900: '#1c327d',
        },
        accent: {
          50: '#effcf9',
          100: '#c9f6ec',
          200: '#93ecd9',
          300: '#56dbc1',
          400: '#26c0a6',
          500: '#0fa38d',
          600: '#0a8374',
          700: '#0c695e',
        },
        // Subtle national tricolour accents
        saffron: '#ff9933',
        indiagreen: '#138808',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #1f4fe0 0%, #3567f0 50%, #0fa38d 100%)',
        'text-gradient': 'linear-gradient(90deg, #1a3fc4 0%, #3567f0 45%, #0fa38d 100%)',
        tricolour: 'linear-gradient(90deg, #ff9933 0 33.3%, #ffffff 33.3% 66.6%, #138808 66.6% 100%)',
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,.04), 0 8px 24px -12px rgba(16,24,40,.10)',
        'card-hover': '0 2px 4px rgba(16,24,40,.05), 0 16px 32px -12px rgba(16,24,40,.16)',
        glow: '0 1px 2px rgba(31,79,224,.25), 0 8px 24px -8px rgba(31,79,224,.45)',
        'glow-teal': '0 1px 2px rgba(15,163,141,.25), 0 8px 24px -8px rgba(15,163,141,.45)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        'fade-in': { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        'scale-in': { '0%': { opacity: 0, transform: 'scale(.97)' }, '100%': { opacity: 1, transform: 'scale(1)' } },
        'slide-in-right': { '0%': { opacity: 0, transform: 'translateX(24px)' }, '100%': { opacity: 1, transform: 'translateX(0)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        aurora: {
          '0%,100%': { transform: 'translate(0,0) scale(1)' },
          '33%': { transform: 'translate(4%,-6%) scale(1.08)' },
          '66%': { transform: 'translate(-5%,4%) scale(.95)' },
        },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        ping2: { '75%,100%': { transform: 'scale(2.2)', opacity: 0 } },
      },
      animation: {
        'fade-up': 'fade-up .5s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fade-in .3s ease-out both',
        'scale-in': 'scale-in .2s cubic-bezier(.2,.7,.2,1) both',
        'slide-in-right': 'slide-in-right .3s cubic-bezier(.2,.7,.2,1) both',
        float: 'float 6s ease-in-out infinite',
        aurora: 'aurora 22s ease-in-out infinite',
        shimmer: 'shimmer 1.6s infinite',
        ping2: 'ping2 1.6s cubic-bezier(0,0,.2,1) infinite',
      },
    },
  },
  plugins: [],
};
