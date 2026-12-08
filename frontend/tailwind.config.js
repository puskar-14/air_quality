/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Theme: #93A392 (Sage / Laurel / Forest Mineral)
        brand: {
          50: '#f3f6f4',
          100: '#e4eae4',
          200: '#cbd6cb',
          300: '#afc0ae',
          400: '#93a392', // Exact Theme #93A392
          500: '#4f634f', // WCAG AA (>= 6.2:1 contrast with crisp white button text)
          600: '#435543',
          700: '#374637',
          800: '#3e473d',
          900: '#333b32',
          950: '#1a201a',
          DEFAULT: '#93A392',
        },
        // Text: #9DC4B5 (Celadon / Mint)
        mint: {
          50: '#ffffff',
          100: '#ffffff',
          200: '#f6faf8',
          300: '#9dc4b5', // Exact Text #9DC4B5
          400: '#e5f3ed',
          500: '#c8e8dc',
          600: '#9dc4b5',
          700: '#9dc4b5',
          800: '#354538',
          900: '#18221b',
          950: '#101512',
          DEFAULT: '#9DC4B5',
        },
        // Dark theme surfaces harmonious with #93A392
        dark: {
          bg: '#101512',      // Deep organic forest-mineral dark base
          surface: '#18221b', // Elevated surface
          card: '#202c23',    // Card background
          border: '#354538',  // Refined sage/mineral border
          hover: '#28372b',   // Interactive hover state
        },
        // Map slate classes to ultra-light and white text colors (Zero dark text)
        slate: {
          50: '#ffffff',
          100: '#ffffff',
          200: '#ffffff',
          300: '#f4f9f7',
          400: '#e5f3ed', // Luminous light white-mint text for all text-slate-400
          500: '#c8e8dc', // Light mint
          600: '#9dc4b5', // User's mint #9DC4B5
          700: '#9dc4b5',
          800: '#354538', // Theme border
          900: '#18221b', // Surface
          950: '#101512', // Background
        },
        // Map gray classes to light/white as well
        gray: {
          50: '#ffffff',
          100: '#ffffff',
          200: '#ffffff',
          300: '#f4f9f7',
          400: '#e5f3ed',
          500: '#c8e8dc',
          600: '#9dc4b5',
          700: '#9dc4b5',
          800: '#354538',
          900: '#18221b',
          950: '#101512',
        },
        // Map cyan classes to mint / sage
        cyan: {
          50: '#ffffff',
          100: '#ffffff',
          200: '#f6faf8',
          300: '#9dc4b5', // Direct map to #9DC4B5
          400: '#9dc4b5',
          500: '#93a392', // Direct map to #93A392
          600: '#778876',
          700: '#5e6e5d',
          800: '#3e473d',
          900: '#333b32',
          950: '#1a201a',
        },
        aqi: {
          good: '#10b981',       // 0-50
          satisfactory: '#84cc16',// 51-100
          moderate: '#f59e0b',   // 101-200
          poor: '#f97316',       // 201-300
          veryPoor: '#ef4444',   // 301-400
          severe: '#7f1d1d',     // 401-500
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace']
      }
    },
  },
  plugins: [],
}
