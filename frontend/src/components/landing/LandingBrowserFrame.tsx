import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { GlassCard } from './shared';

export function LandingBrowserFrame({
  children,
  className,
  url = 'brandmirror.app',
}: {
  children: ReactNode;
  className?: string;
  url?: string;
}) {
  return (
    <GlassCard className={cn('overflow-hidden p-0', className)} hover={false}>
      <div className="flex items-center gap-2 border-b border-white/8 bg-[#010810]/60 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
        <span className="ml-2 truncate text-xs text-slate-500">{url}</span>
      </div>
      <div className="bg-[#071225]/90">{children}</div>
    </GlassCard>
  );
}
