import { defineConfig } from 'tailwindcss'

export default defineConfig({
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0f0f0f',
        foreground: '#ffffff',
        primary: {
          DEFAULT: '#00ffd5',
          foreground: '#000000',
        },
        secondary: {
          DEFAULT: '#ff7b54',
          foreground: '#ffffff',
        },
        accent: {
          DEFAULT: '#1a1a1a',
          foreground: '#ffffff',
        },
        muted: {
          DEFAULT: '#262626',
          foreground: '#a3a3a3',
        },
        border: '#404040',
        input: '#262626',
        ring: '#00ffd5',
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'float': 'float 3s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        glow: {
          '0%': { boxShadow: '0 0 5px #00ffd5' },
          '100%': { boxShadow: '0 0 20px #00ffd5, 0 0 30px #00ffd5' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
      boxShadow: {
        'neumorphic': '8px 8px 16px #0a0a0a, -8px -8px 16px #1a1a1a',
        'neumorphic-inset': 'inset 8px 8px 16px #0a0a0a, inset -8px -8px 16px #1a1a1a',
        'glow': '0 0 20px rgba(0, 255, 213, 0.3)',
        'glow-orange': '0 0 20px rgba(255, 123, 84, 0.3)',
      },
    },
  },
  plugins: [],
})

