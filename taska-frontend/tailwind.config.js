// tailwind.config.js

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx}',
    './src/pages/**/*.{js,ts,jsx,tsx}',
    './src/components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: "#1DA1F2",
        secondary: "#14171A",
        accent: "#657786",
        background: "#E1E8ED",
        border: "#AAB8C2",
        hover: "#E8F5FE",
      },
      animation: {
        pulse: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        pulse: {
          '0%, 100%': { opacity: 0.3, transform: 'scale(1)' },
          '50%': { opacity: 0.15, transform: 'scale(1.5)' },
        },
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms')({
      strategy: 'base', // Изменено с 'class' на 'base'
    }),
    // Добавляем пользовательский плагин для переопределения стилей чекбоксов
    function ({ addBase }) {
      addBase({
        'input[type="checkbox"]': {
          color: 'black !important',
          borderRadius: '9999px !important',
          borderColor: '#D1D5DB !important',
          backgroundColor: 'white !important',
        },
        'input[type="checkbox"]:checked': {
          backgroundColor: 'black !important',
          backgroundImage: `url("data:image/svg+xml,%3csvg viewBox='0 0 16 16' fill='white' xmlns='http://www.w3.org/2000/svg'%3e%3cpath d='M12.207 4.793a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0l-2-2a1 1 0 011.414-1.414L6.5 9.086l4.293-4.293a1 1 0 011.414 0z'/%3e%3c/svg%3e") !important`,
        },
      });
    },
  ],
  future: {
    hoverOnlyWhenSupported: true,
  },
};