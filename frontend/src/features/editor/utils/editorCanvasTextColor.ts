/** Readable text on the editor's light placeholder chrome (not final template render). */
export function editorCanvasTextColor(color?: string): string {
  if (!color) return '#0f172a';
  const hex = color.trim().toLowerCase();
  if (!hex.startsWith('#')) return color;

  let raw = hex.slice(1);
  if (raw.length === 3) {
    raw = raw
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (raw.length < 6) return color;

  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return color;

  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.72 ? '#0f172a' : color;
}

export function placeholderUsesVariables(text: string): boolean {
  return text.includes('{{');
}
