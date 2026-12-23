import { brand, chartColors } from './brand';

export const colors = {
  primary: brand.blue,
  accent: brand.purple,
  cyan: brand.cyan,
  indigo: brand.indigo,
  success: brand.success,
  warning: brand.warning,
  danger: brand.danger,
  background: '#FAFBFC',
  dark: brand.bgPrimary,
} as const;

export { brand, chartColors };

export const typography = {
  display: 'text-4xl md:text-5xl font-semibold tracking-tight',
  h1: 'text-3xl font-semibold tracking-tight',
  h2: 'text-2xl font-semibold tracking-tight',
  h3: 'text-xl font-semibold tracking-tight',
  body: 'text-sm leading-relaxed',
  caption: 'text-xs text-muted-foreground',
  label: 'text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground',
} as const;

export const motion = {
  spring: { type: 'spring' as const, stiffness: 380, damping: 32 },
  smooth: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const },
  page: {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -8 },
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
} as const;
