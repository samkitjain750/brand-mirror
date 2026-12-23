import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download, Layers, Share2, Store } from 'lucide-react';
import { adminApi } from '@/services';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface, Badge } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { SkeletonDetailPage } from '@/components/primitives/SkeletonLayouts';

export default function AdminManufacturerDetailPage() {
  const { manufacturerId = '' } = useParams();
  const { data: manufacturer, isLoading } = useQuery({
    queryKey: ['admin', 'manufacturers', manufacturerId],
    queryFn: async () => (await adminApi.getManufacturer(manufacturerId)).data.data,
    enabled: Boolean(manufacturerId),
  });

  if (isLoading) {
    return <SkeletonDetailPage />;
  }

  if (!manufacturer) {
    return <p className="text-destructive">Manufacturer not found.</p>;
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" className="-ml-2 gap-2" asChild>
        <Link to="/admin/manufacturers">
          <ArrowLeft className="h-4 w-4" />
          All manufacturers
        </Link>
      </Button>

      <FadeIn>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">{manufacturer.companyName}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              @{manufacturer.username}
              {manufacturer.contactName ? ` · ${manufacturer.contactName}` : ''}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant={manufacturer.status === 'ACTIVE' ? 'success' : 'danger'}>
                {manufacturer.status}
              </Badge>
              <Badge variant="default">{manufacturer.plan}</Badge>
            </div>
          </div>
        </div>
      </FadeIn>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Retailers', value: manufacturer.stats.retailers, icon: Store },
          { label: 'Templates', value: manufacturer.stats.templates, icon: Layers },
          { label: 'Downloads', value: manufacturer.stats.downloads, icon: Download },
          { label: 'Shares', value: manufacturer.stats.shares, icon: Share2 },
        ].map(({ label, value, icon: Icon }) => (
          <Surface key={label} className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{value.toLocaleString()}</p>
              </div>
              <Icon className="h-6 w-6 text-muted-foreground" />
            </div>
          </Surface>
        ))}
      </div>

      <Surface className="space-y-4 p-5">
        <h3 className="font-semibold">Account details</h3>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <Detail label="Email" value={manufacturer.email ?? manufacturer.contactEmail ?? '—'} />
          <Detail label="Phone" value={manufacturer.phone ?? '—'} />
          <Detail
            label="Limits"
            value={`${manufacturer.maxRetailers ?? '∞'} retailers · ${manufacturer.maxTemplates ?? '∞'} templates`}
          />
          <Detail label="Created" value={new Date(manufacturer.createdAt).toLocaleDateString()} />
        </dl>
      </Surface>

      <Surface className="p-5">
        <h3 className="font-semibold">Retailers under this manufacturer</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          View and filter all retailers from the{' '}
          <Link to={`/admin/retailers?manufacturerId=${manufacturer.id}`} className="text-primary hover:underline">
            platform retailers page
          </Link>
          .
        </p>
      </Surface>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}
