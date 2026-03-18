/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      /* ── COLORS — Pure Amber Gold + Black + White ── */
      colors: {
        primary: {
          DEFAULT: "#F59E0B",     /* Amber-500 */
          hover:   "#D97706",     /* Amber-600 */
          light:   "#FBBF24",     /* Amber-400 */
          pale:    "#FCD34D",     /* Amber-300 */
          deep:    "#B45309",     /* Amber-700 */
          glow:    "rgba(245,158,11,0.30)",
        },
        secondary: {
          DEFAULT: "#000000",
          light:   "#18181B",
        },
        amber: {
          50:  "#FFFBEB",
          100: "#FEF3C7",
          200: "#FDE68A",
          300: "#FCD34D",
          400: "#FBBF24",
          500: "#F59E0B",
          600: "#D97706",
          700: "#B45309",
          800: "#92400E",
          900: "#78350F",
          950: "#451A03",
        },
        surface: {
          light: "#FFFFFF",
          soft:  "#F4F4F5",
          warm:  "#FFFBEB",
          muted: "#E4E4E7",
        },
        dark: {
          base:    "#080809",
          surface: "#111113",
          soft:    "#1A1A1D",
          border:  "#242428",
          muted:   "#303036",
        },
      },

      /* ── FONTS ── */
      fontFamily: {
        sans:    ["'Outfit'", "-apple-system", "BlinkMacSystemFont", "'Segoe UI'", "Roboto", "sans-serif"],
        display: ["'Inter'", "'Outfit'", "sans-serif"],
        mono:    ["'JetBrains Mono'", "'Fira Code'", "monospace"],
      },

      /* ── FONT SIZES ── */
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '0.875rem' }],
      },

      /* ── BORDER RADIUS ── */
      borderRadius: {
        '4xl':  '2rem',
        '5xl':  '2.5rem',
        '6xl':  '3rem',
        '7xl':  '3.5rem',
        'card': '1.5rem',
        'pill': '9999px',
      },

      /* ── SPACING ── */
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '26': '6.5rem',
        '30': '7.5rem',
        '88': '22rem',
        '92': '23rem',
        '128': '32rem',
      },

      /* ── SHADOWS — All amber-tinted ── */
      boxShadow: {
        'soft':           '0 2px 8px 0 rgba(0,0,0,0.06)',
        'card':           '0 4px 16px 0 rgba(0,0,0,0.08), 0 1px 4px 0 rgba(0,0,0,0.04)',
        'card-hover':     '0 20px 60px 0 rgba(0,0,0,0.14), 0 8px 20px 0 rgba(0,0,0,0.08)',
        'premium':        '0 24px 64px 0 rgba(0,0,0,0.12), 0 4px 16px 0 rgba(0,0,0,0.06)',
        'amber-glow':     '0 0 24px 0 rgba(245,158,11,0.40), 0 0 8px 0 rgba(245,158,11,0.20)',
        'amber-glow-sm':  '0 0 14px 0 rgba(245,158,11,0.30)',
        'amber-glow-lg':  '0 0 60px 0 rgba(245,158,11,0.50), 0 0 24px 0 rgba(245,158,11,0.25)',
        'inner-sm':       'inset 0 1px 3px 0 rgba(0,0,0,0.08)',
        'input':          '0 0 0 3px rgba(245,158,11,0.22)',
        'input-dark':     '0 0 0 3px rgba(245,158,11,0.30)',
        'glass':          '0 8px 32px 0 rgba(0,0,0,0.08), inset 0 1px 0 0 rgba(255,255,255,0.6)',
        'glass-dark':     '0 8px 32px 0 rgba(0,0,0,0.4), inset 0 1px 0 0 rgba(255,255,255,0.05)',
        'nav':            '0 1px 0 0 rgba(0,0,0,0.06), 0 4px 16px 0 rgba(0,0,0,0.04)',
        'modal':          '0 32px 96px 0 rgba(0,0,0,0.24), 0 8px 32px 0 rgba(0,0,0,0.12)',
        'btn':            '0 4px 20px 0 rgba(245,158,11,0.40), 0 2px 8px 0 rgba(245,158,11,0.25)',
        'btn-hover':      '0 8px 36px 0 rgba(245,158,11,0.60), 0 4px 16px 0 rgba(245,158,11,0.35)',
      },

      /* ── BACKDROP BLUR ── */
      backdropBlur: {
        xs:   '2px',
        '2xl':'40px',
        '3xl':'64px',
      },

      /* ── KEYFRAMES ── */
      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeInDown: {
          '0%':   { opacity: '0', transform: 'translateY(-14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideUp: {
          '0%':   { opacity: '0', transform: 'translateY(28px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%':   { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)',    opacity: '1' },
        },
        slideInLeft: {
          '0%':   { transform: 'translateX(-100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)',     opacity: '1' },
        },
        scaleIn: {
          '0%':   { opacity: '0', transform: 'scale(0.90) translateY(10px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        cardEntrance: {
          '0%':   { opacity: '0', transform: 'scale(0.88) translateY(20px)' },
          '60%':  { opacity: '1', transform: 'scale(1.03) translateY(-4px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition:  '200% 0' },
        },
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 12px rgba(245,158,11,0.25), 0 0 24px rgba(245,158,11,0.10)' },
          '50%':      { boxShadow: '0 0 24px rgba(245,158,11,0.55), 0 0 48px rgba(245,158,11,0.20)' },
        },
        textShimmer: {
          '0%':   { backgroundPosition: '0% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        morphBlob: {
          '0%':   { borderRadius: '60% 40% 30% 70% / 60% 30% 70% 40%' },
          '25%':  { borderRadius: '30% 60% 70% 40% / 50% 60% 30% 60%' },
          '50%':  { borderRadius: '50% 60% 30% 60% / 30% 40% 70% 50%' },
          '75%':  { borderRadius: '40% 60% 50% 40% / 60% 30% 40% 60%' },
          '100%': { borderRadius: '60% 40% 30% 70% / 60% 30% 70% 40%' },
        },
        heartbeat: {
          '0%, 100%': { transform: 'scale(1)' },
          '14%': { transform: 'scale(1.18)' },
          '28%': { transform: 'scale(1)' },
          '42%': { transform: 'scale(1.12)' },
          '70%': { transform: 'scale(1)' },
        },
        pulseRing: {
          '0%':   { transform: 'scale(0.95)', boxShadow: '0 0 0 0 rgba(245,158,11,0.55)' },
          '70%':  { transform: 'scale(1)',    boxShadow: '0 0 0 12px rgba(245,158,11,0)' },
          '100%': { transform: 'scale(0.95)', boxShadow: '0 0 0 0 rgba(245,158,11,0)' },
        },
        bounceDot: {
          '0%, 80%, 100%': { transform: 'scale(0)' },
          '40%':           { transform: 'scale(1)' },
        },
        pageEnter: {
          '0%':   { opacity: '0', transform: 'translateY(16px) scale(0.99)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },

      /* ── ANIMATIONS ── */
      animation: {
        'fade-in':        'fadeIn 0.55s cubic-bezier(0.16,1,0.3,1) both',
        'fade-in-down':   'fadeInDown 0.45s cubic-bezier(0.16,1,0.3,1) both',
        'slide-up':       'slideUp 0.6s cubic-bezier(0.16,1,0.3,1) both',
        'slide-in-right': 'slideInRight 0.4s cubic-bezier(0.16,1,0.3,1) both',
        'slide-in-left':  'slideInLeft 0.4s cubic-bezier(0.16,1,0.3,1) both',
        'scale-in':       'scaleIn 0.35s cubic-bezier(0.34,1.56,0.64,1) both',
        'card-entrance':  'cardEntrance 0.5s cubic-bezier(0.34,1.56,0.64,1) both',
        'float':          'float 4s ease-in-out infinite',
        'shimmer':        'shimmer 1.5s linear infinite',
        'glow-pulse':     'glowPulse 2.5s ease-in-out infinite',
        'text-shimmer':   'textShimmer 3s linear infinite',
        'morph':          'morphBlob 8s ease-in-out infinite',
        'pulse-ring':     'pulseRing 1.5s ease-out infinite',
        'bounce-dot':     'bounceDot 1.4s ease-in-out infinite both',
        'heartbeat':      'heartbeat 1.4s ease-in-out infinite',
        'spin-slow':      'spin 3s linear infinite',
        'page-enter':     'pageEnter 0.5s cubic-bezier(0.16,1,0.3,1) both',
      },

      /* ── TRANSITION TIMING ── */
      transitionTimingFunction: {
        'spring':      'cubic-bezier(0.16, 1, 0.3, 1)',
        'smooth':      'cubic-bezier(0.4, 0, 0.2, 1)',
        'bounce-out':  'cubic-bezier(0.34, 1.56, 0.64, 1)',
        'snap':        'cubic-bezier(0.87, 0, 0.13, 1)',
        'elastic':     'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
      },

      /* ── TRANSITION DURATION ── */
      transitionDuration: {
        '400': '400ms',
        '600': '600ms',
        '800': '800ms',
      },

      /* ── SCALES ── */
      scale: {
        '102': '1.02',
        '103': '1.03',
        '107': '1.07',
        '112': '1.12',
        '98':  '0.98',
        '96':  '0.96',
        '94':  '0.94',
      },

      /* ── BLUR ── */
      blur: { xs: '2px' },

      /* ── Z-INDEX ── */
      zIndex: {
        '60': '60', '70': '70', '80': '80', '90': '90',
        '100': '100', '110': '110', '200': '200',
        '999': '999', '1000': '1000',
      },
    },
  },
  plugins: [],
}