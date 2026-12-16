/** Paleta fechada em 5 cores: cream, ink, brand, cta, sand. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F4EFE6', // editorial claro (arquétipo 3) + grade de loja (4)
        ink: '#1E1B19',
        brand: '#A85A42',
        cta: '#A85A42',
        sand: '#D8C9B7',
        gold: '#B99558',
        muted: '#3D362F',
      },
      fontFamily: {
        serif: ['"Fraunces Variable"', 'Georgia', 'serif'],
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      // Escala 1.25 a partir de 16px. Nada abaixo de 16px.
      fontSize: {
        xs: ['1rem', { lineHeight: '1.5' }],
        sm: ['1rem', { lineHeight: '1.5' }],
        base: ['1rem', { lineHeight: '1.6' }],
        lg: ['1.25rem', { lineHeight: '1.5' }],
        xl: ['1.5625rem', { lineHeight: '1.3' }],
        '2xl': ['1.953rem', { lineHeight: '1.2' }],
        '3xl': ['2.441rem', { lineHeight: '1.15' }],
        '4xl': ['3.052rem', { lineHeight: '1.1' }],
        '5xl': ['3.815rem', { lineHeight: '1.05' }],
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        fadeOut: { from: { opacity: 1 }, to: { opacity: 0 } },
        bag: {
          '0%,100%': { transform: 'translateY(0)' },
          '30%': { transform: 'translateY(-6px)' },
          '55%': { transform: 'translateY(0)' },
          '75%': { transform: 'translateY(-3px)' },
        },
        num: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } },
        shimmer: { '0%': { backgroundPosition: '200% 0' }, '100%': { backgroundPosition: '-200% 0' } },
      },
      animation: {
        'fade-in': 'fadeIn 300ms ease-out both',
        'fade-out': 'fadeOut 300ms ease-out both',
        bag: 'bag 500ms ease-out',
        num: 'num 220ms ease-out both',
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
};
