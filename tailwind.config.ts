import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        tendly: {
          canvas: '#FAFBF9', // Warm White
          surface: '#FFFFFF',
          sage: '#E8F2EB', // Soft Sage
          mint: '#E8F2EB',
          'mint-soft': '#F2F7F4',
          ink: '#26332D', // Charcoal
          subink: '#46564F',
          muted: '#84918A', // Muted Grey
          line: '#DCE7DF',
          green: '#72B889', // Fresh Green
          'green-dark': '#246B4B', // Forest Green
          forest: '#246B4B', // Forest Green
          amber: '#D97706',
          'amber-soft': '#FEF3C7',
          crimson: '#DC2626',
          'crimson-soft': '#FEE2E2',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        editorial: ['"Manrope"', '"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        heading: ['"Manrope"', '"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        editorial: '0 4px 20px -4px rgba(38, 51, 45, 0.06), 0 1px 4px -1px rgba(38, 51, 45, 0.04)',
        pill: '0 8px 26px -6px rgba(36, 107, 75, 0.12), 0 1px 4px rgba(38, 51, 45, 0.05)',
      },
      borderRadius: {
        card: '28px',
      },
    },
  },
  plugins: [],
};

export default config;
