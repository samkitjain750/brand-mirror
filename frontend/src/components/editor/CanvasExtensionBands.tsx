import type { CSSProperties } from 'react';
import type { CanvasExtensions, ExtensionFill } from '@/types';
import { extensionFillToCss, getContentDimensions, getExtensionSizes } from '@/utils/canvasExtensions';

interface CanvasExtensionBandsProps {
  extensions?: CanvasExtensions;
  canvasWidth: number;
  canvasHeight: number;
  zoom?: number;
}

export function CanvasExtensionBands({
  extensions,
  canvasWidth,
  canvasHeight,
  zoom = 1,
}: CanvasExtensionBandsProps) {
  const sizes = getExtensionSizes(extensions);
  if (!sizes.top && !sizes.right && !sizes.bottom && !sizes.left) return null;

  const content = getContentDimensions(canvasWidth / zoom, canvasHeight / zoom, extensions);

  const cx = content.x * zoom;
  const cy = content.y * zoom;
  const cw = content.width * zoom;
  const ch = content.height * zoom;

  const bands: { key: string; style: CSSProperties; fill: ExtensionFill }[] = [];

  if (sizes.top && extensions?.top) {
    bands.push({
      key: 'top',
      fill: extensions.top.fill,
      style: { left: 0, top: 0, width: canvasWidth, height: sizes.top * zoom },
    });
  }
  if (sizes.bottom && extensions?.bottom) {
    bands.push({
      key: 'bottom',
      fill: extensions.bottom.fill,
      style: { left: 0, top: cy + ch, width: canvasWidth, height: sizes.bottom * zoom },
    });
  }
  if (sizes.left && extensions?.left) {
    bands.push({
      key: 'left',
      fill: extensions.left.fill,
      style: { left: 0, top: cy, width: sizes.left * zoom, height: ch },
    });
  }
  if (sizes.right && extensions?.right) {
    bands.push({
      key: 'right',
      fill: extensions.right.fill,
      style: { left: cx + cw, top: cy, width: sizes.right * zoom, height: ch },
    });
  }

  return (
    <>
      {bands.map((band) => (
        <div
          key={band.key}
          className="pointer-events-none absolute z-[1]"
          style={{ ...band.style, ...extensionFillToCss(band.fill) }}
        />
      ))}
    </>
  );
}
