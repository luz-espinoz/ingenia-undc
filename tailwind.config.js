/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        undc: {
          primary: '#0B2545',      // Azul Institucional UNDC
          primaryDark: '#071830',
          secondary: '#1E3A8A',    // Azul Académico
          emerald: '#047857',      // Verde Esmeralda Institucional
          emeraldBright: '#10B981',
          accent: '#D97706',       // Dorado Institucional
          accentBright: '#F59E0B',
          accentHover: '#B45309',
          accentLight: '#FEF3C7',
          bg: '#F8FAFC',           // Superficie neutra clara
          success: '#047857',
          warning: '#D97706',
          danger: '#DC2626',
          sidebar: '#0B2545',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
