import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { assetsApi } from '@/services';
import { getErrorMessage } from '@/services/api';
import { toast } from '@/components/ui/use-toast';
import { Input } from '@/components/primitives/Input';
import { NumberInput } from '@/components/primitives/NumberInput';
import type { ExtensionFill, ExtensionFillType } from '@/types';
import { cn } from '@/lib/utils';
import { resolveAssetUrl } from '@/utils/resolveLogoUrl';

interface ExtensionFillEditorProps {
  fill: ExtensionFill;
  onChange: (fill: ExtensionFill) => void;
  compact?: boolean;
  allowedTypes?: ExtensionFillType[];
}

const ALL_FILL_TYPES: { id: ExtensionFillType; label: string }[] = [
  { id: 'color', label: 'Solid' },
  { id: 'gradient', label: 'Gradient' },
  { id: 'image', label: 'Image' },
];

export function ExtensionFillEditor({
  fill,
  onChange,
  compact,
  allowedTypes = ['color', 'gradient', 'image'],
}: ExtensionFillEditorProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const fillTypes = ALL_FILL_TYPES.filter((type) => allowedTypes.includes(type.id));

  const setType = (type: ExtensionFillType) => {
    if (type === 'color') {
      onChange({ type: 'color', color: fill.color ?? '#ffffff' });
    } else if (type === 'gradient') {
      onChange({
        type: 'gradient',
        gradient: fill.gradient ?? {
          type: 'linear',
          angle: 180,
          stops: [
            { offset: 0, color: '#1e293b' },
            { offset: 100, color: '#0f172a' },
          ],
        },
      });
    } else {
      onChange({ type: 'image', imageUrl: fill.imageUrl, imageFit: fill.imageFit ?? 'cover' });
    }
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const res = await assetsApi.uploadBackground(file);
      onChange({
        type: 'image',
        imageUrl: res.data.data.url,
        imageFit: fill.imageFit ?? 'cover',
      });
      toast({ title: 'Extension image added' });
    } catch (err) {
      toast({ title: 'Upload failed', description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={cn('space-y-2', compact && 'text-xs')}>
      <div className="flex gap-1 rounded-lg border border-border p-0.5">
        {fillTypes.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setType(t.id)}
            className={cn(
              'flex-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
              fill.type === t.id
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-accent',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {fill.type === 'color' && (
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={fill.color ?? '#ffffff'}
            onChange={(e) => onChange({ type: 'color', color: e.target.value })}
            className="h-9 w-12 cursor-pointer rounded border border-border bg-transparent"
          />
          <Input
            value={fill.color ?? '#ffffff'}
            onChange={(e) => onChange({ type: 'color', color: e.target.value })}
            className="h-9 font-mono text-xs"
          />
        </div>
      )}

      {fill.type === 'gradient' && fill.gradient && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <select
              className="h-9 flex-1 rounded-xl border border-border bg-background px-2 text-xs"
              value={fill.gradient.type}
              onChange={(e) =>
                onChange({
                  type: 'gradient',
                  gradient: {
                    ...fill.gradient!,
                    type: e.target.value as 'linear' | 'radial',
                  },
                })
              }
            >
              <option value="linear">Linear</option>
              <option value="radial">Radial</option>
            </select>
            {fill.gradient.type === 'linear' && (
              <NumberInput
                value={fill.gradient.angle ?? 180}
                min={0}
                max={360}
                integer
                onChange={(angle) =>
                  onChange({
                    type: 'gradient',
                    gradient: {
                      ...fill.gradient!,
                      angle,
                    },
                  })
                }
                className="h-9 w-24 shrink-0"
                title="Angle (deg)"
              />
            )}
          </div>
          {(fill.gradient.stops ?? []).slice(0, 2).map((stop, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-8 text-[10px] text-muted-foreground">{i === 0 ? 'Start' : 'End'}</span>
              <input
                type="color"
                value={stop.color}
                onChange={(e) => {
                  const stops = [...(fill.gradient!.stops ?? [])];
                  stops[i] = { ...stops[i], color: e.target.value };
                  onChange({ type: 'gradient', gradient: { ...fill.gradient!, stops } });
                }}
                className="h-8 w-10 cursor-pointer rounded border border-border"
              />
            </div>
          ))}
          <div
            className="h-8 rounded-lg border border-border"
            style={{
              background:
                fill.gradient.type === 'radial'
                  ? `radial-gradient(circle, ${fill.gradient.stops.map((s) => `${s.color} ${s.offset}%`).join(', ')})`
                  : `linear-gradient(${fill.gradient.angle ?? 180}deg, ${fill.gradient.stops.map((s) => `${s.color} ${s.offset}%`).join(', ')})`,
            }}
          />
        </div>
      )}

      {fill.type === 'image' && (
        <div className="space-y-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImageUpload(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border text-xs hover:bg-accent"
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Uploading…' : fill.imageUrl ? 'Replace image' : 'Upload image'}
          </button>
          {fill.imageUrl && (
            <img src={resolveAssetUrl(fill.imageUrl) ?? fill.imageUrl} alt="" className="h-16 w-full rounded-lg object-cover" />
          )}
          <select
            className="h-9 w-full rounded-xl border border-border bg-background px-2 text-xs"
            value={fill.imageFit ?? 'cover'}
            onChange={(e) =>
              onChange({
                type: 'image',
                imageUrl: fill.imageUrl,
                imageFit: e.target.value as 'cover' | 'contain' | 'fill',
              })
            }
          >
            <option value="cover">Cover</option>
            <option value="contain">Contain</option>
            <option value="fill">Stretch</option>
          </select>
        </div>
      )}
    </div>
  );
}
