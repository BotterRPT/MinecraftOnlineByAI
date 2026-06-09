module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'minecraft-dark': '#0d0d0d',
        'minecraft-green': '#1dd92d',
        'minecraft-stone': '#7f7f7f',
        'minecraft-grass': '#5caf62',
        'minecraft-dirt': '#8b5a2b',
      },
      fontFamily: {
        'minecraft': ['Minecraftia', 'monospace'],
        'pixelated': ['Courier New', 'monospace'],
      },
      animation: {
        'pulse-glow': 'pulse-glow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'block-break': 'block-break 0.3s ease-out',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 5px rgba(29, 217, 45, 0.5)' },
          '50%': { boxShadow: '0 0 20px rgba(29, 217, 45, 0.8)' },
        },
        'block-break': {
          '0%': { transform: 'scale(1)', opacity: '1' },
          '100%': { transform: 'scale(0.8)', opacity: '0' },
        },
      },
    },
  },
  plugins: [],
};
