import { FONT_CATEGORIES, DEFAULT_FONT_FAMILY } from '@/features/editor/utils/fonts';
import { cn } from '@/lib/utils';

type FontFamilySelectProps = {
  value: string;
  onChange: (fontFamily: string) => void;
  className?: string;
};

export function FontFamilySelect({ value, onChange, className }: FontFamilySelectProps) {
  return (
    <select
      value={value || DEFAULT_FONT_FAMILY}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'h-7 w-full rounded-md border border-border bg-background pl-2 pr-7 text-xs',
        className,
      )}
    >
      {FONT_CATEGORIES.map((category) => (
        <optgroup key={category.label} label={category.label}>
          {category.fonts.map((font) => (
            <option key={font} value={font} style={{ fontFamily: font }}>
              {font}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
