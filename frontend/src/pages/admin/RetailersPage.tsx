import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Store } from 'lucide-react';
import { adminApi } from '@/services';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface, Badge } from '@/components/primitives/Surface';
import { Input } from '@/components/primitives/Input';
import { SkeletonTableBody } from '@/components/primitives/SkeletonLayouts';

export default function AdminRetailersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const manufacturerId = searchParams.get('manufacturerId') ?? '';
  const [state, setState] = useState(searchParams.get('state') ?? '');
  const [city, setCity] = useState(searchParams.get('city') ?? '');
  const [status, setStatus] = useState(searchParams.get('status') ?? '');

  const filters = useMemo(
    () => ({
      manufacturerId: manufacturerId || undefined,
      state: state.trim() || undefined,
      city: city.trim() || undefined,
      status: status || undefined,
    }),
    [manufacturerId, state, city, status],
  );

  const { data: retailers = [], isLoading } = useQuery({
    queryKey: ['admin', 'retailers', filters],
    queryFn: async () => (await adminApi.listRetailers(filters)).data.data,
  });

  const { data: manufacturers = [] } = useQuery({
    queryKey: ['admin', 'manufacturers'],
    queryFn: async () => (await adminApi.listManufacturers()).data.data,
  });

  const applyFilters = () => {
    const next = new URLSearchParams();
    if (manufacturerId) next.set('manufacturerId', manufacturerId);
    if (state.trim()) next.set('state', state.trim());
    if (city.trim()) next.set('city', city.trim());
    if (status) next.set('status', status);
    setSearchParams(next);
  };

  return (
    <div className="space-y-6">
      <FadeIn>
        <div>
          <h2 className="text-2xl font-semibold">All retailers</h2>
          <p className="text-muted-foreground">Platform-wide retailer directory across every manufacturer.</p>
        </div>
      </FadeIn>

      <Surface className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted-foreground">Manufacturer</span>
          <select
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
            value={manufacturerId}
            onChange={(e) => setSearchParams(e.target.value ? { manufacturerId: e.target.value } : {})}
          >
            <option value="">All manufacturers</option>
            {manufacturers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.companyName}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted-foreground">State</span>
          <Input value={state} onChange={(e) => setState(e.target.value)} placeholder="Rajasthan" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted-foreground">City</span>
          <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Jaipur" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted-foreground">Status</span>
          <select
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Any status</option>
            <option value="ACTIVE">Active</option>
            <option value="HOLD">Hold</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </label>
        <div className="flex items-end">
          <button
            type="button"
            onClick={applyFilters}
            className="h-10 w-full rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            Apply filters
          </button>
        </div>
      </Surface>

      <FadeIn delay={0.05}>
        <Surface padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Retailer</th>
                  <th className="px-4 py-3 font-medium">Manufacturer</th>
                  <th className="px-4 py-3 font-medium">Location</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <SkeletonTableBody rows={8} columns={4} />
                ) : (
                  retailers.map((r) => (
                    <tr key={r.id} className="border-b border-border/40 last:border-0">
                      <td className="px-4 py-3">
                        <div className="font-medium">{r.storeName}</div>
                        {r.retailerName && (
                          <div className="text-xs text-muted-foreground">{r.retailerName}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">{r.manufacturerName}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {[r.city, r.state].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={r.status === 'ACTIVE' ? 'success' : 'default'}>{r.status}</Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {!isLoading && retailers.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
              <Store className="h-10 w-10 text-muted-foreground" />
              <p className="text-muted-foreground">No retailers match these filters.</p>
            </div>
          )}
        </Surface>
      </FadeIn>
    </div>
  );
}
