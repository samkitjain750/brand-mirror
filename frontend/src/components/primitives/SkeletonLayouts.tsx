import { cn } from '@/lib/utils';
import { Skeleton } from './Skeleton';
import { Surface } from './Surface';

export function SkeletonStatCards({
  count = 4,
  className,
  columnsClassName = 'grid-cols-2 lg:grid-cols-4',
}: {
  count?: number;
  className?: string;
  columnsClassName?: string;
}) {
  return (
    <div className={cn('grid gap-4', columnsClassName, className)}>
      {Array.from({ length: count }).map((_, i) => (
        <Surface key={i} className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-3">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-16" />
            </div>
            <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
          </div>
        </Surface>
      ))}
    </div>
  );
}

export function SkeletonTableBody({
  rows = 6,
  columns = 4,
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, row) => (
        <tr key={row} className="border-b border-border/40">
          {Array.from({ length: columns }).map((__, col) => (
            <td key={col} className="px-4 py-3">
              <Skeleton className={cn('h-4', col === 0 ? 'w-32' : 'w-20')} />
              {col === 0 && <Skeleton className="mt-2 h-3 w-24" />}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function SkeletonTable({
  rows = 6,
  columns = 4,
  minWidth = 'min-w-[640px]',
}: {
  rows?: number;
  columns?: number;
  minWidth?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className={cn('w-full text-sm', minWidth)}>
        <thead>
          <tr className="border-b border-border/60 bg-muted/30">
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i} className="px-4 py-3 text-left">
                <Skeleton className="h-3 w-16" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <SkeletonTableBody rows={rows} columns={columns} />
        </tbody>
      </table>
    </div>
  );
}

export function SkeletonChart({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-end justify-between gap-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton
            key={i}
            className="w-full rounded-t-md"
            style={{ height: `${40 + ((i * 17) % 80)}px` }}
          />
        ))}
      </div>
      <div className="flex justify-between">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-2 w-6" />
        ))}
      </div>
    </div>
  );
}

export function SkeletonBarList({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="grid grid-cols-[4.5rem_1fr_3rem] items-center gap-3">
          <Skeleton className="h-3 w-10" />
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="ml-auto h-3 w-6" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCardGrid({
  count = 8,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'grid auto-rows-fr gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4',
        className,
      )}
    >
      {Array.from({ length: count }).map((_, i) => (
        <Surface key={i} padding="md" className="min-h-[14.5rem] space-y-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-3 w-2/3" />
        </Surface>
      ))}
    </div>
  );
}

export function SkeletonTemplateCards({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <Surface key={i} padding="none" className="overflow-hidden">
          <Skeleton className="aspect-[4/5] w-full rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </Surface>
      ))}
    </div>
  );
}

export function SkeletonFeaturedCarousel({ count = 4 }: { count?: number }) {
  return (
    <div className="flex gap-3 overflow-hidden">
      {Array.from({ length: count }).map((_, i) => (
        <Surface key={i} padding="none" className="w-44 shrink-0 overflow-hidden sm:w-52">
          <Skeleton className="aspect-[3/4] w-full rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </Surface>
      ))}
    </div>
  );
}

export function SkeletonListRows({ count = 8 }: { count?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-border/60 bg-background/25 p-3"
        >
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="mt-2 h-3 w-56" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonDetailPage() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-36" />
      <div className="space-y-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-48" />
        <div className="flex gap-2">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      </div>
      <SkeletonStatCards count={4} columnsClassName="grid-cols-2 lg:grid-cols-4" />
      <Surface className="space-y-4 p-5">
        <Skeleton className="h-5 w-32" />
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-40" />
            </div>
          ))}
        </div>
      </Surface>
    </div>
  );
}

export function SkeletonRetailerDetailPage() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-28" />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <Skeleton className="h-20 w-20 shrink-0 rounded-2xl" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-72" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24 rounded-lg" />
            <Skeleton className="h-9 w-24 rounded-lg" />
          </div>
        </div>
      </div>
      <SkeletonStatCards count={4} />
      <Surface padding="lg" className="space-y-4">
        <Skeleton className="h-5 w-40" />
        <SkeletonChart className="h-48" />
      </Surface>
    </div>
  );
}

export function SkeletonAnalyticsPage() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Surface key={i} className="p-5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-3 h-8 w-16" />
            <Skeleton className="mt-4 h-10 w-full rounded-lg" />
          </Surface>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Surface padding="lg">
          <Skeleton className="mb-4 h-5 w-40" />
          <SkeletonChart className="h-72" />
        </Surface>
        <Surface padding="lg">
          <Skeleton className="mb-4 h-5 w-36" />
          <SkeletonListRows count={5} />
        </Surface>
      </div>
    </div>
  );
}

export function SkeletonDrawerDetail() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="shrink-0 space-y-3 border-b border-border/50 px-6 py-5">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>
      <div className="flex-1 space-y-4 px-6 py-5">
        <Surface className="space-y-3 p-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="grid grid-cols-[120px_1fr] gap-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-full max-w-xs" />
            </div>
          ))}
        </Surface>
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="h-4 w-4 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SkeletonFormBlock({ fields = 4 }: { fields?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonLogoGrid({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-border/60">
          <Skeleton className="h-32 w-full rounded-none" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonAuthShell() {
  return (
    <div className="flex h-[100dvh] overflow-hidden bg-background">
      <aside className="hidden w-60 shrink-0 border-r border-border/60 p-4 md:block">
        <Skeleton className="mb-8 h-8 w-32" />
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-lg" />
          ))}
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 items-center justify-between border-b border-border/60 px-4 md:px-8">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="mx-auto max-w-[1400px] space-y-6">
            <div className="space-y-2">
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-4 w-80" />
            </div>
            <SkeletonStatCards count={4} />
            <Surface padding="lg">
              <SkeletonChart className="h-64" />
            </Surface>
          </div>
        </main>
      </div>
    </div>
  );
}

export function SkeletonLandingPage() {
  return (
    <div className="landing-page relative min-h-screen overflow-x-hidden bg-[#020817]">
      <div className="relative z-10 border-b border-white/5">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-7 w-32 bg-white/10" />
          <div className="hidden items-center gap-6 sm:flex">
            <Skeleton className="h-3 w-16 bg-white/10" />
            <Skeleton className="h-3 w-16 bg-white/10" />
            <Skeleton className="h-3 w-16 bg-white/10" />
          </div>
          <Skeleton className="h-9 w-24 rounded-full bg-white/10" />
        </div>
      </div>
      <main className="relative z-10 mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-8 lg:py-28">
        <div className="space-y-5">
          <Skeleton className="h-3 w-48 bg-white/10" />
          <Skeleton className="h-12 w-full max-w-md bg-white/10" />
          <Skeleton className="h-12 w-4/5 max-w-sm bg-white/10" />
          <Skeleton className="h-5 w-full max-w-lg bg-white/10" />
          <Skeleton className="h-5 w-3/4 max-w-md bg-white/10" />
          <Skeleton className="mt-2 h-11 w-36 rounded-full bg-white/10" />
        </div>
        <div className="relative mx-auto w-full max-w-sm lg:max-w-none">
          <Skeleton className="aspect-[853/1278] w-full rounded-2xl bg-white/10" />
          <Skeleton className="absolute -right-4 top-8 hidden aspect-[853/1278] w-[85%] rounded-2xl bg-white/5 lg:block" />
          <Skeleton className="absolute -left-4 top-16 hidden aspect-[853/1278] w-[85%] rounded-2xl bg-white/5 lg:block" />
        </div>
      </main>
      <div className="relative z-10 mx-auto max-w-6xl space-y-16 px-4 pb-20 sm:px-6 lg:px-8">
        <div className="space-y-6">
          <Skeleton className="mx-auto h-4 w-32 bg-white/10" />
          <div className="flex justify-center gap-8">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-24 rounded-lg bg-white/10" />
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-2xl bg-white/10" />
          ))}
        </div>
      </div>
    </div>
  );
}
