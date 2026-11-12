/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        undc: {
          primary: '#0b3d91',      // Azul institucional primario
          primaryDark: '#082d6b',
          secondary: '#145da0',    // Azul secundario
          accent: '#d4af37',       // Dorado acento
          accentHover: '#c59f2d',
          accentLight: '#fbf7ea',
          bg: '#f4f6f9',           // Fondo claro
          success: '#16a34a',      // Verde éxito
          warning: '#ca8a04',      // Ámbar alerta
          danger: '#dc2626',
          sidebar: '#072b66',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

