import { Download, Eye, Share2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  categoryBadgeClass,
  categoryLabel,
  dashboardBadgeClass,
  dashboardBadgeLabel,
  type DashboardTemplateBadge,
  type MarketplaceTemplate,
} from '@/lib/templateMarketplace';
import { Surface } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';

export function DashboardTodaysTemplateCard({
  template,
  badges,
  onPreview,
  onDownload,
  onShare,
  downloading = false,
  sharing = false,
}: {
  template: MarketplaceTemplate;
  badges: DashboardTemplateBadge[];
  onPreview: () => void;
  onDownload: () => void;
  onShare: () => void;
  downloading?: boolean;
  sharing?: boolean;
}) {
  const caption = template.caption?.trim();

  return (
    <Surface
      padding="none"
      className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/[0.06] via-surface-elevated to-transparent"
    >
      <div className="flex flex-col sm:flex-row">
        <div className="relative aspect-[4/5] w-full shrink-0 overflow-hidden bg-muted sm:aspect-auto sm:w-[min(42%,14rem)] sm:min-h-[17rem] lg:w-[min(38%,16rem)]">
          {template.backgroundImage ? (
            <img
              src={resolveAssetUrl(template.backgroundImage) ?? template.backgroundImage}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full min-h-[12rem] items-center justify-center text-sm text-muted-foreground">
              Preview
            </div>
          )}

          <div className="absolute left-2 top-2 z-10 flex max-w-[calc(100%-1rem)] flex-wrap gap-1">
            <span className="inline-flex items-center gap-1 rounded-md bg-primary px-2 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-primary-foreground shadow-md ring-1 ring-black/20">
              <Sparkles className="h-3 w-3" aria-hidden />
              Today
            </span>
            {badges.map((badge) => (
              <span
                key={badge}
                className={cn(
                  'rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide shadow-md ring-1 ring-black/25',
                  dashboardBadgeClass(badge),
                )}
              >
                {dashboardBadgeLabel(badge)}
              </span>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 p-4 sm:p-5 lg:p-6">
          <div className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-primary sm:text-xs">
              Today&apos;s template
            </p>
            <h3 className="text-lg font-semibold leading-tight tracking-tight sm:text-xl">{template.name}</h3>
            <span
              className={cn(
                'inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                categoryBadgeClass(template.category),
              )}
            >
              {categoryLabel(template.category)}
            </span>
            {caption ? (
              <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{caption}</p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Preview with your store branding, then download or share on WhatsApp and social.
              </p>
            )}
            <p className="text-[11px] text-muted-foreground/80">Picked for you · refreshes daily</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={downloading || sharing}
              onClick={onPreview}
              className="min-w-[7.5rem] flex-1 sm:flex-none"
            >
              <Eye className="h-4 w-4" />
              Preview
            </Button>
            <Button
              size="sm"
              disabled={downloading || sharing}
              onClick={onDownload}
              className="min-w-[7.5rem] flex-1 sm:flex-none"
            >
              <Download className="h-4 w-4" />
              {downloading ? 'Preparing…' : 'Download'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={downloading || sharing}
              onClick={onShare}
              className="min-w-[7.5rem] flex-1 sm:flex-none"
            >
              <Share2 className="h-4 w-4" />
              {sharing ? 'Preparing…' : 'Share'}
            </Button>
          </div>
        </div>
      </div>
    </Surface>
  );
}
