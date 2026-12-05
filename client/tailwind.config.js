/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        /* Semantic tokens — flip automatically in dark mode (see index.css) */
        bg: 'rgb(var(--c-bg) / <alpha-value>)',
        card: 'rgb(var(--c-card) / <alpha-value>)',
        card2: 'rgb(var(--c-card2) / <alpha-value>)',
        fg: 'rgb(var(--c-fg) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        line: 'rgb(var(--c-line) / <alpha-value>)',
        /* Brand palette (constant in both modes) */
        ink: '#100C09',
        espresso: '#1B1410',
        coal: '#241B15',
        smoke: '#3A2E25',
        cream: '#FBF7F0',
        ivory: '#F5EFE5',
        sand: '#EADFCF',
        saffron: {
          DEFAULT: '#E0A126',
          50: '#FDF7E8',
          100: '#FBEBC5',
          200: '#F7D78B',
          300: '#F0C254',
          400: '#E0A126',
          500: '#C9871A',
          600: '#A96C14',
          700: '#875314',
          800: '#6C4216',
          900: '#5A3716',
        },
        wine: {
          DEFAULT: '#7B2D26',
          light: '#9C3B33',
          dark: '#5C1F1A',
        },
        clay: '#C1663B',
        sage: '#5E7355',
        leaf: '#2E9E4F',
        chili: '#D64545',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        accent: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 4px 24px -6px rgba(16,12,9,0.10)',
        card: '0 10px 40px -12px rgba(16,12,9,0.18)',
        gold: '0 8px 30px -8px rgba(224,161,38,0.45)',
        inner: 'inset 0 2px 8px rgba(16,12,9,0.06)',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.6s cubic-bezier(0.22,1,0.36,1) both',
        'fade-in': 'fadeIn 0.5s ease both',
        shimmer: 'shimmer 1.4s linear infinite',
        float: 'float 5s ease-in-out infinite',
        marquee: 'marquee 32s linear infinite',
        'scale-in': 'scaleIn 0.25s cubic-bezier(0.22,1,0.36,1) both',
        'slide-down': 'slideDown 0.25s cubic-bezier(0.22,1,0.36,1) both',
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #F0C254 0%, #E0A126 45%, #C9871A 100%)',
        'dark-gradient': 'linear-gradient(160deg, #1B1410 0%, #100C09 60%, #241B15 100%)',
        'wine-gradient': 'linear-gradient(135deg, #9C3B33 0%, #7B2D26 60%, #5C1F1A 100%)',
      },
    },
  },
  plugins: [],
};
