import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ActivityFeedItem } from '@/lib/retailerDashboard';

const CARD_SURFACE =
  'group relative overflow-hidden rounded-2xl border border-white/[0.08] p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-lg hover:shadow-primary/10 sm:p-5';

const CARD_GRADIENT =
  'bg-[linear-gradient(135deg,rgba(59,130,246,0.08),rgba(139,92,246,0.08))] backdrop-blur-[20px]';

function activityLabel(item: ActivityFeedItem): string {
  switch (item.type) {
    case 'download':
      return `Downloaded ${item.templateName}`;
    case 'share':
      return `Shared ${item.templateName}`;
    case 'view':
      return `Viewed ${item.templateName}`;
    default:
      return item.templateName;
  }
}

function activityDotClass(type: ActivityFeedItem['type']): string {
  switch (type) {
    case 'download':
      return 'bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.6)]';
    case 'share':
      return 'bg-violet-400 shadow-[0_0_8px_rgba(139,92,246,0.6)]';
    case 'view':
      return 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.5)]';
    default:
      return 'bg-muted';
  }
}

export function DashboardRecentActivityCard({ feed }: { feed: ActivityFeedItem[] }) {
  return (
    <article className={cn(CARD_SURFACE, CARD_GRADIENT)}>
      <div
        className="pointer-events-none absolute -left-6 bottom-0 h-28 w-28 rounded-full bg-blue-500/10 blur-2xl"
        aria-hidden
      />

      <div className="relative">
        <h2 className="text-sm font-semibold tracking-tight">Recent activity</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">Your latest template actions</p>
      </div>

      {feed.length > 0 ? (
        <ul className="relative mt-4 space-y-2.5">
          {feed.map((item, index) => (
            <li
              key={`${item.type}-${item.templateName}`}
              className="animate-fade-in-up flex items-center gap-2.5 text-xs text-muted-foreground"
              style={{ animationDelay: `${0.06 * index}s` }}
            >
              <span
                className={cn('h-1.5 w-1.5 shrink-0 rounded-full', activityDotClass(item.type))}
              />
              <span className="min-w-0 truncate text-foreground/90">{activityLabel(item)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="relative mt-4 text-xs text-muted-foreground">
          Preview or download a template to see activity here.
        </p>
      )}

      <Link
        to="/retailer/templates"
        className="relative mt-4 inline-flex min-h-9 items-center gap-1 rounded-md py-1 text-xs font-medium text-primary transition-colors hover:text-primary/80"
      >
        Browse templates <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </article>
  );
}
