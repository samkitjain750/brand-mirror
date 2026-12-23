import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/services';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface } from '@/components/primitives/Surface';
import { SkeletonBarList, SkeletonListRows } from '@/components/primitives/SkeletonLayouts';

export default function AdminAnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: async () => (await adminApi.getDashboard()).data.data,
  });

  return (
    <div className="space-y-6">
      <FadeIn>
        <h2 className="text-2xl font-semibold">Platform analytics</h2>
        <p className="text-muted-foreground">Cross-manufacturer engagement and usage trends.</p>
      </FadeIn>

      <div className="grid gap-6 lg:grid-cols-2">
        <Surface className="p-5">
          <h3 className="font-semibold">Downloads by month</h3>
          <div className="mt-4 space-y-3">
            {isLoading ? (
              <SkeletonBarList rows={6} />
            ) : (
              <>
                {(data?.downloadsByMonth ?? []).map((row) => {
                  const max = Math.max(...(data?.downloadsByMonth ?? []).map((r) => r.downloads), 1);
                  return (
                    <div key={row.month} className="grid grid-cols-[5rem_1fr_3rem] items-center gap-3 text-sm">
                      <span className="text-muted-foreground">{row.month}</span>
                      <div className="h-2 rounded-full bg-muted">
                        <div className="h-2 rounded-full bg-primary" style={{ width: `${(row.downloads / max) * 100}%` }} />
                      </div>
                      <span className="text-right tabular-nums">{row.downloads}</span>
                    </div>
                  );
                })}
                {!data?.downloadsByMonth?.length && (
                  <p className="text-sm text-muted-foreground">No data yet.</p>
                )}
              </>
            )}
          </div>
        </Surface>

        <Surface className="p-5">
          <h3 className="font-semibold">Top manufacturers by downloads</h3>
          <div className="mt-4 space-y-2">
            {isLoading ? (
              <SkeletonListRows count={5} />
            ) : (
              (data?.topManufacturers ?? []).map((row, i) => (
                <div key={row.manufacturerId} className="flex justify-between rounded-lg border border-border/50 px-3 py-2 text-sm">
                  <span>#{i + 1} {row.companyName}</span>
                  <span className="tabular-nums text-muted-foreground">{row.downloads}</span>
                </div>
              ))
            )}
          </div>
        </Surface>
      </div>
    </div>
  );
}
