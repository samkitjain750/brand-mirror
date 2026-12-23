import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Store } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  brandCompletenessPercent,
  formatBrandLastUpdated,
  type BrandCheckItem,
} from '@/lib/retailerDashboard';
import { Button } from '@/components/primitives/Button';

const CARD_SURFACE =
  'group relative overflow-hidden rounded-2xl border border-white/[0.08] p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-lg hover:shadow-primary/10 sm:p-5';

const CARD_GRADIENT =
  'bg-[linear-gradient(135deg,rgba(59,130,246,0.08),rgba(139,92,246,0.08))] backdrop-blur-[20px]';

function CircularProgressRing({
  percent,
  logoUrl,
  replay,
  compact = false,
}: {
  percent: number;
  logoUrl: string | null;
  replay: number;
  compact?: boolean;
}) {
  const size = compact ? 72 : 80;
  const stroke = 5;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="block -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-white/10"
        />
        <circle
          key={replay}
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#brandProgressGradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:drop-shadow-[0_0_8px_rgba(59,130,246,0.55)]"
        />
        <defs>
          <linearGradient id="brandProgressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center p-3">
        {logoUrl ? (
          <img
            src={logoUrl}
            alt=""
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center rounded-full bg-primary/15 text-primary">
            <Store className="h-5 w-5" />
          </span>
        )}
      </div>
      {percent >= 100 && (
        <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md ring-2 ring-background">
          <Check className="h-3 w-3 stroke-[3]" />
        </span>
      )}
    </div>
  );
}

export function DashboardBrandAssetsCard({
  items,
  completeCount,
  logoUrl,
  lastUpdatedIso,
}: {
  items: BrandCheckItem[];
  completeCount: number;
  logoUrl: string | null;
  lastUpdatedIso: string | null;
}) {
  const total = items.length;
  const percent = brandCompletenessPercent(completeCount, total);
  const isComplete = percent >= 100;
  const [ringReplay, setRingReplay] = useState(0);

  return (
    <article
      className={cn(CARD_SURFACE, CARD_GRADIENT)}
      onMouseEnter={() => setRingReplay((n) => n + 1)}
    >
      <div
        className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-violet-500/10 blur-2xl"
        aria-hidden
      />

      <div className="relative flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight">Brand assets</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Profile applied to every creative</p>
        </div>
        {isComplete ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-400 sm:text-[10px]">
            <Check className="h-3 w-3" />
            {percent}% complete
          </span>
        ) : (
          <span className="text-sm font-semibold tabular-nums text-primary">{percent}%</span>
        )}
      </div>

      <div className="relative mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div className="flex justify-center sm:justify-start">
          <CircularProgressRing percent={percent} logoUrl={logoUrl} replay={ringReplay} compact />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500 transition-[width] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: `${percent}%` }}
            />
          </div>
          <ul className="space-y-1.5">
            {items.map((item, index) => (
              <li
                key={item.key}
                className="animate-fade-in-up flex items-center gap-2 text-xs"
                style={{ animationDelay: `${0.08 * index}s` }}
              >
                <span
                  className={cn(
                    'flex h-4 w-4 shrink-0 items-center justify-center rounded-full',
                    item.done
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  {item.done ? <Check className="h-2.5 w-2.5" /> : '—'}
                </span>
                <span className={item.done ? 'text-foreground' : 'text-muted-foreground'}>
                  {item.done ? item.doneLabel : `${item.label} missing`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="relative mt-4 flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-muted-foreground">{formatBrandLastUpdated(lastUpdatedIso)}</p>
        <Button variant="outline" size="sm" className="h-9 w-full bg-background/40 text-xs sm:h-8 sm:w-auto" asChild>
          <Link to="/retailer/profile">
            Manage <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>
    </article>
  );
}
