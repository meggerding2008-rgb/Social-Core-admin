/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#2D4F73',
          accent: '#3A6491',
          white: '#FFFFFF',
          mist: '#F3F5F8',
          border: '#DDE3EB',
        },
      },
      borderRadius: {
        card: '16px',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(45, 79, 115, 0.04), 0 8px 24px rgba(45, 79, 115, 0.06)',
        header: '0 1px 0 rgba(45, 79, 115, 0.06)',
      },
      letterSpacing: {
        tightish: '-0.015em',
      },
    },
  },
  plugins: [],
};
