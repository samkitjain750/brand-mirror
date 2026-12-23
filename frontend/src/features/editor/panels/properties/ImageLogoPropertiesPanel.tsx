import { useRef, useState } from 'react';
import { Expand, Maximize2, RefreshCw, StretchHorizontal, Upload } from 'lucide-react';
import type { EditorPlaceholder } from '@/types';
import { useBrandAssets } from '@/hooks/useBrandAssets';
import { useEditorStore } from '@/store/editorStore';
import { assetsApi } from '@/services';
import { toast } from '@/components/ui/use-toast';
import { getErrorMessage } from '@/services/api';
import { cn } from '@/lib/utils';
import { LogoImageWithFallback } from '@/components/editor/LogoImage';
import { TextAlignRow } from './AlignmentGrid';
import { PositionTab } from './PositionTab';
import {
  IconToggle,
  PropertyPanelHeader,
  PropertyRow,
  PropertySection,
  PropertyTabs,
} from './shared';
import { getPropertyHeader } from './propertyLabels';

const TABS = [
  { id: 'content', label: 'Content' },
  { id: 'position', label: 'Position' },
];

type FitMode = 'contain' | 'cover' | 'fill';

const FIT_OPTIONS: { mode: FitMode; title: string; icon: typeof Maximize2 }[] = [
  { mode: 'contain', title: 'Contain', icon: Maximize2 },
  { mode: 'cover', title: 'Cover', icon: Expand },
  { mode: 'fill', title: 'Stretch', icon: StretchHorizontal },
];

interface ImageLogoPropertiesPanelProps {
  selected: EditorPlaceholder;
}

export function ImageLogoPropertiesPanel({ selected }: ImageLogoPropertiesPanelProps) {
  const [tab, setTab] = useState('content');
  const fileRef = useRef<HTMLInputElement>(null);
  const updatePlaceholder = useEditorStore((s) => s.updatePlaceholder);
  const applyLogoPreset = useEditorStore((s) => s.applyLogoPreset);
  const commitHistory = useEditorStore((s) => s.commitHistory);
  const brandAssets = useBrandAssets();
  const styles = selected.styles || {};
  const header = getPropertyHeader(selected);
  const isMfgLogo = selected.type === 'MFG_LOGO';
  const isImage = selected.type === 'IMAGE';
  const manufacturerLogos = brandAssets.manufacturerLogos ?? [];
  const fit = (styles.objectFit || 'contain') as FitMode;

  const replaceImage = async (file: File) => {
    try {
      const res = await assetsApi.uploadBackground(file);
      commitHistory();
      updatePlaceholder(selected.id, {
        styles: { ...styles, imageUrl: res.data.data.url },
      });
      toast({ title: 'Image updated' });
    } catch (err) {
      toast({ title: 'Upload failed', description: getErrorMessage(err), variant: 'destructive' });
    }
  };

  return (
    <>
      <PropertyPanelHeader title={header.title} subtitle={header.subtitle} />
      <PropertyTabs tabs={TABS} active={tab} onChange={setTab} />
      <div className="space-y-3 p-3">
        {tab === 'content' && (
          <div className="space-y-3">
            {isMfgLogo && manufacturerLogos.length > 0 && (
              <PropertySection title="Brand logo">
                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    title="Primary logo"
                    onClick={() => {
                      commitHistory();
                      updatePlaceholder(selected.id, { styles: { ...styles, brandLogoId: undefined } });
                    }}
                    className={cn(
                      'flex h-10 items-center justify-center rounded-md border text-[9px]',
                      !styles.brandLogoId
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border/60 text-muted-foreground hover:border-primary/40',
                    )}
                  >
                    Primary
                  </button>
                  {manufacturerLogos.map((logo) => (
                    <button
                      key={logo.id}
                      type="button"
                      title={logo.name}
                      onClick={() => {
                        commitHistory();
                        updatePlaceholder(selected.id, { styles: { ...styles, brandLogoId: logo.id } });
                      }}
                      className={cn(
                        'flex h-10 min-w-0 items-center justify-center overflow-hidden rounded-md border p-0.5',
                        styles.brandLogoId === logo.id
                          ? 'border-primary ring-1 ring-primary/30'
                          : 'border-border/60 hover:border-primary/40',
                      )}
                    >
                      <LogoImageWithFallback
                        src={logo.url}
                        alt={logo.name}
                        layout="intrinsic"
                        className="max-h-9 max-w-full"
                      />
                    </button>
                  ))}
                </div>
              </PropertySection>
            )}

            <PropertySection title="Fit mode">
              <div className="grid grid-cols-3 gap-1">
                {FIT_OPTIONS.map(({ mode, title, icon: Icon }) => (
                  <IconToggle
                    key={mode}
                    active={fit === mode}
                    title={title}
                    onClick={() =>
                      updatePlaceholder(selected.id, {
                        styles: { ...styles, objectFit: mode },
                      })
                    }
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </IconToggle>
                ))}
              </div>
            </PropertySection>

            {isImage && (
              <PropertySection title="Replace">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void replaceImage(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex h-7 w-full items-center justify-center gap-1.5 rounded-md border border-border/60 text-[11px] hover:bg-accent/50"
                >
                  <Upload className="h-3 w-3" />
                  Upload image
                </button>
              </PropertySection>
            )}

            {(isMfgLogo || selected.type === 'RET_LOGO') && (
              <PropertyRow label="Reset">
                <button
                  type="button"
                  onClick={() => applyLogoPreset(selected.id)}
                  className="flex h-7 w-full items-center justify-center gap-1.5 rounded-md border border-border/60 text-[11px] hover:bg-accent/50"
                >
                  <RefreshCw className="h-3 w-3" />
                  Default square
                </button>
              </PropertyRow>
            )}

            <PropertySection title="Alignment">
              <TextAlignRow
                value={(styles.align as 'left' | 'center' | 'right') || 'center'}
                onChange={(align) => {
                  commitHistory();
                  updatePlaceholder(selected.id, { styles: { ...styles, align } });
                }}
              />
            </PropertySection>
          </div>
        )}

        {tab === 'position' && <PositionTab selected={selected} />}
      </div>
    </>
  );
}
