import defaultTheme from 'tailwindcss/defaultTheme';

/**
 * Reference a channel-based CSS custom property so Tailwind opacity modifiers resolve.
 * @param name - The custom property, e.g. `--ink`
 * @returns The colour for Tailwind's theme
 */
const ch = (name) => `rgb(var(${name}) / <alpha-value>)`;

/** Tailwind's spacing scale in px, like the type, so a larger browser font size can't stretch the gaps around fixed-size text. */
const spacing = Object.fromEntries(
  Object.entries(defaultTheme.spacing).map(([key, value]) => [key, value.endsWith('rem') ? `${parseFloat(value) * 16}px` : value]),
);

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Hover styles apply only where the pointer can hover, so a tap never leaves one stuck.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    screens: {
      sm: '560px',
      md: '760px',
      lg: '900px',
    },
    spacing,
    extend: {
      colors: {
        paper: ch('--paper'),
        hover: ch('--hover'),
        ink: ch('--ink'),
        'ink-2': ch('--ink-2'),
        'ink-3': ch('--ink-3'),
        line: ch('--line'),
        'line-2': ch('--line-2'),
        'line-3': ch('--line-3'),
        wave: ch('--wave'),
        up: ch('--up'),
        down: ch('--down'),
        flat: ch('--flat'),
      },
      fontFamily: {
        sans: [
          '"Söhne"',
          '"Suisse Int\'l"',
          '"Switzer"',
          '"Helvetica Neue"',
          '-apple-system',
          '"SF Pro Text"',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
      },
      maxWidth: {
        rail: '1200px',
      },
    },
  },
  plugins: [],
};
