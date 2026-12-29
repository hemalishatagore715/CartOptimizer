/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'sans-serif',
        ],
      },
      colors: {
        canvas: '#F7F6F2',
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#FBFBFA',
          subtle: '#F2F1EC',
        },
        line: {
          DEFAULT: '#E6E4DE',
          strong: '#D4D1C8',
          subtle: '#EEEDE8',
        },
        ink: {
          DEFAULT: '#0D1B2A',
          secondary: '#4A5563',
          muted: '#6E7885',
          subtle: '#8A929C',
        },
        navy: {
          950: '#08121D',
          900: '#0D1B2A',
          800: '#1B2D41',
          700: '#2E4156',
        },
        brand: {
          50: '#F0F9F8',
          100: '#DAEFEC',
          200: '#B6DFDA',
          600: '#0D7A72',
          700: '#0F6B64',
          800: '#0C5550',
        },
        caution: {
          50: '#FCF8F0',
          100: '#F7EBD5',
          200: '#EBD5AD',
          600: '#A66A14',
          700: '#8A560D',
          800: '#6F440A',
        },
        danger: {
          50: '#FCF4F4',
          100: '#F7E1E1',
          200: '#EBC8C8',
          600: '#A83232',
          700: '#8F2929',
        },
      },
      borderRadius: {
        card: '12px',
        control: '8px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(13, 27, 42, 0.03), 0 6px 20px -12px rgba(13, 27, 42, 0.06)',
        elevated:
          '0 1px 3px rgba(13, 27, 42, 0.04), 0 14px 36px -18px rgba(13, 27, 42, 0.11)',
        control: '0 1px 2px rgba(13, 27, 42, 0.04)',
      },
    },
  },
  plugins: [],
};
