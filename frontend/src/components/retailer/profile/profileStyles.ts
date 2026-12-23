import { cn } from '@/lib/utils';

export const profileGlassCard = cn(
  'relative overflow-hidden rounded-2xl border border-white/[0.08] shadow-sm',
  'bg-[linear-gradient(135deg,rgba(59,130,246,0.08),rgba(139,92,246,0.08))] backdrop-blur-[20px]',
  'transition-all duration-300 hover:border-primary/30 hover:shadow-md hover:shadow-primary/5',
);

export const profileSectionTitle = 'text-sm font-semibold tracking-tight text-foreground';
export const profileSectionSubtitle = 'mt-0.5 text-xs text-muted-foreground';
