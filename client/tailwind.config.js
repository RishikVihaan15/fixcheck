/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'page':    ['28px', { lineHeight: '1.2', fontWeight: '700' }],
        'section': ['18px', { lineHeight: '1.3', fontWeight: '600' }],
        'body':    ['16px', { lineHeight: '1.5' }],
        'label':   ['14px', { lineHeight: '1.4' }],
      },
      borderRadius: {
        card: '12px',
        btn:  '8px',
      },
      boxShadow: {
        card: '0 1px 4px 0 rgb(0 0 0 / 0.08)',
      },
      colors: {
        brand: {
          600: '#2563eb',
          700: '#1d4ed8',
        },
        status: {
          'open-bg':        '#fee2e2',
          'open-text':      '#991b1b',
          'fixed-bg':       '#fef9c3',
          'fixed-text':     '#854d0e',
          'verified-bg':    '#dcfce7',
          'verified-text':  '#166534',
          'reopened-bg':    '#ffedd5',
          'reopened-text':  '#9a3412',
        },
      },
    },
  },
  plugins: [],
};
