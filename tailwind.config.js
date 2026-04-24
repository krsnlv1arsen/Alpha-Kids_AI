export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // AlphaKids Brand Colors (Duolingo-inspired)
        primary: {
          orange: '#FF9500',
          blue: '#1CB0F6',
          purple: '#CE82FF',
          pink: '#FF66C4',
          yellow: '#FFC800',
        },
        // Semantic colors
        success: '#58CC02',
        warning: '#FFC800',
        error: '#FF4B4B',
        // Neutral grays
        gray: {
          50: '#F7F7F7',
          100: '#E5E5E5',
          200: '#AFAFAF',
          300: '#777777',
          400: '#4B4B4B',
          500: '#3C3C3C',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Nunito', 'Inter', 'system-ui', 'sans-serif'],
        logo: ['avenir-black', 'Avenir', 'Nunito', 'sans-serif'],
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        'soft': '0 2px 8px rgba(0, 0, 0, 0.08)',
        'card': '0 4px 12px rgba(0, 0, 0, 0.1)',
        'hover': '0 8px 24px rgba(0, 0, 0, 0.15)',
      },
    },
  },
  plugins: [],
};
