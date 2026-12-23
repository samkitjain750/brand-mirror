import { Download, Eye, Share2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  dashboardBadgeClass,
  dashboardBadgeLabel,
  formatTemplateUpdated,
  type DashboardTemplateBadge,
  type MarketplaceTemplate,
} from '@/lib/templateMarketplace';
import { Surface } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';

export function DashboardFeaturedCard({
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
  return (
    <Surface
      padding="none"
      className="group flex w-[min(78vw,13.5rem)] shrink-0 snap-start flex-col overflow-hidden transition-shadow hover:shadow-md hover:shadow-primary/10 sm:w-[10rem]"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-muted">
        {template.backgroundImage ? (
          <img
            src={resolveAssetUrl(template.backgroundImage) ?? template.backgroundImage}
            alt=""
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[10px] text-muted-foreground">
            Preview
          </div>
        )}

        <div className="absolute left-1.5 top-1.5 z-10 flex max-w-[calc(100%-0.75rem)] flex-wrap gap-1">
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

        <div className="absolute inset-0 hidden flex-col items-center justify-center gap-1.5 bg-background/80 opacity-0 backdrop-blur-[1px] transition-opacity duration-200 group-hover:opacity-100 sm:flex">
          <Button
            size="sm"
            variant="glass"
            className="h-7 min-w-[96px] px-2 text-xs"
            disabled={downloading || sharing}
            onClick={(e) => {
              e.stopPropagation();
              onPreview();
            }}
          >
            <Eye className="h-3 w-3" /> Preview
          </Button>
          <Button
            size="sm"
            className="h-7 min-w-[96px] px-2 text-xs"
            disabled={downloading || sharing}
            onClick={(e) => {
              e.stopPropagation();
              onDownload();
            }}
          >
            <Download className="h-3 w-3" />
            {downloading ? '…' : 'Download'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-7 min-w-[96px] bg-background/90 px-2 text-xs"
            disabled={downloading || sharing}
            onClick={(e) => {
              e.stopPropagation();
              onShare();
            }}
          >
            <Share2 className="h-3 w-3" />
            {sharing ? '…' : 'Share'}
          </Button>
        </div>
      </div>

      <div className="space-y-1 border-t border-border/50 px-2.5 py-2 sm:space-y-0.5">
        <p className="line-clamp-2 text-xs font-semibold leading-snug sm:line-clamp-1 sm:leading-tight" title={template.name}>
          {template.name}
        </p>
        <p className="text-[10px] text-muted-foreground">{formatTemplateUpdated(template.updatedAt)}</p>

        <div className="flex gap-1.5 pt-1 sm:hidden">
          <Button
            size="sm"
            variant="outline"
            className="h-8 flex-1 px-2"
            disabled={downloading || sharing}
            onClick={(e) => {
              e.stopPropagation();
              onPreview();
            }}
          >
            <Eye className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            className="h-8 flex-1 px-2"
            disabled={downloading || sharing}
            onClick={(e) => {
              e.stopPropagation();
              onDownload();
            }}
          >
            <Download className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 flex-1 px-2"
            disabled={downloading || sharing}
            onClick={(e) => {
              e.stopPropagation();
              onShare();
            }}
          >
            <Share2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </Surface>
  );
}
