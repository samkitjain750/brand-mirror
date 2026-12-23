import { Download, Eye, Share2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  categoryBadgeClass,
  categoryLabel,
  formatTemplateUpdated,
  type MarketplaceTemplate,
} from '@/lib/templateMarketplace';
import { Surface } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';

export function TemplateMarketplaceCard({
  template,
  onPreview,
  onDownload,
  onShare,
  compact,
  downloading = false,
  sharing = false,
}: {
  template: MarketplaceTemplate;
  onPreview: () => void;
  onDownload: () => void;
  onShare: () => void;
  compact?: boolean;
  downloading?: boolean;
  sharing?: boolean;
}) {
  return (
    <Surface
      padding="none"
      className={cn(
        'group flex flex-col overflow-hidden transition-shadow hover:shadow-lg hover:shadow-primary/5',
        compact ? 'w-[9.5rem] shrink-0 snap-start sm:w-[10.75rem]' : 'w-full',
      )}
    >
      <div className={cn('relative overflow-hidden bg-muted', compact ? 'aspect-[4/5]' : 'aspect-[5/6]')}>
        {template.backgroundImage ? (
          <img
            src={resolveAssetUrl(template.backgroundImage) ?? template.backgroundImage}
            alt=""
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-muted to-secondary text-xs text-muted-foreground">
            No preview
          </div>
        )}

        <span
          className={cn(
            'absolute left-2 top-2 z-10 max-w-[calc(100%-1rem)] rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase leading-none tracking-wide shadow-md ring-1 ring-black/25 sm:px-2 sm:text-[10px]',
            categoryBadgeClass(template.category),
          )}
        >
          {categoryLabel(template.category)}
        </span>

        <div className="absolute inset-0 hidden flex-col items-center justify-center gap-2 bg-background/75 opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-hover:opacity-100 sm:flex">
          <Button
            size="sm"
            variant="glass"
            className="h-8 min-w-[108px]"
            disabled={downloading || sharing}
            onClick={(e) => {
              e.stopPropagation();
              onPreview();
            }}
          >
            <Eye className="h-3.5 w-3.5" /> Preview
          </Button>
          <Button
            size="sm"
            className="h-8 min-w-[108px]"
            disabled={downloading || sharing}
            onClick={(e) => {
              e.stopPropagation();
              onDownload();
            }}
          >
            <Download className="h-3.5 w-3.5" />
            {downloading ? 'Preparing…' : 'Download'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 min-w-[108px] bg-background/80"
            disabled={downloading || sharing}
            onClick={(e) => {
              e.stopPropagation();
              onShare();
            }}
          >
            <Share2 className="h-3.5 w-3.5" />
            {sharing ? 'Preparing…' : 'Share'}
          </Button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 border-t border-border/50 p-2.5 sm:p-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground" title={template.name}>
          {template.name}
        </h3>
        <p className="text-[11px] text-muted-foreground">{formatTemplateUpdated(template.updatedAt)}</p>

        <div className="mt-1 flex gap-1.5 sm:hidden">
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
