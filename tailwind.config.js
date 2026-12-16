/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        canvas: '#131417',
        subtle: '#17181C',
        void: '#131417',
        surface: '#1B1D23',
        elevated: '#23262E',
        ink: {
          primary: '#ECEEF2',
          secondary: '#A6ADBB',
          muted: '#727988',
        },
        optical: '#DCE1EB',
      },
      borderColor: {
        hairline: 'rgba(255, 255, 255, 0.065)',
        'hairline-active': 'rgba(255, 255, 255, 0.16)',
      },
      transitionTimingFunction: {
        architectural: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};
