/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Consolas', 'monospace']
      },
      colors: {
        // Brand / accent system driven by CSS variables so themes can swap them.
        titan: {
          cyan: 'rgb(var(--titan-cyan) / <alpha-value>)',
          blue: 'rgb(var(--titan-blue) / <alpha-value>)',
          violet: 'rgb(var(--titan-violet) / <alpha-value>)',
          magenta: 'rgb(var(--titan-magenta) / <alpha-value>)',
          emerald: 'rgb(var(--titan-emerald) / <alpha-value>)',
          amber: 'rgb(var(--titan-amber) / <alpha-value>)',
          rose: 'rgb(var(--titan-rose) / <alpha-value>)'
        },
        surface: {
          base: 'rgb(var(--surface-base) / <alpha-value>)',
          raised: 'rgb(var(--surface-raised) / <alpha-value>)',
          overlay: 'rgb(var(--surface-overlay) / <alpha-value>)',
          border: 'rgb(var(--surface-border) / <alpha-value>)'
        },
        content: {
          primary: 'rgb(var(--content-primary) / <alpha-value>)',
          secondary: 'rgb(var(--content-secondary) / <alpha-value>)',
          muted: 'rgb(var(--content-muted) / <alpha-value>)'
        }
      },
      boxShadow: {
        glow: '0 0 24px -4px rgb(var(--titan-cyan) / 0.45)',
        'glow-lg': '0 0 48px -8px rgb(var(--titan-violet) / 0.55)',
        panel: '0 8px 40px -12px rgba(0, 0, 0, 0.55)'
      },
      backgroundImage: {
        'grid-faint':
          'linear-gradient(rgb(var(--surface-border) / 0.35) 1px, transparent 1px), linear-gradient(90deg, rgb(var(--surface-border) / 0.35) 1px, transparent 1px)',
        'titan-gradient':
          'linear-gradient(135deg, rgb(var(--titan-cyan)) 0%, rgb(var(--titan-violet)) 50%, rgb(var(--titan-magenta)) 100%)'
      },
      backgroundSize: {
        grid: '32px 32px'
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' }
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' }
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' }
        }
      },
      animation: {
        'pulse-glow': 'pulse-glow 3s ease-in-out infinite',
        shimmer: 'shimmer 2s infinite',
        float: 'float 6s ease-in-out infinite'
      }
    }
  },
  plugins: []
}
