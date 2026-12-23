import { cn } from '@/lib/utils';

type LimitedTextFieldProps = {
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  minLength?: number;
  placeholder?: string;
  className?: string;
  showCounter?: boolean;
};

export function LimitedTextField({
  value,
  onChange,
  maxLength,
  minLength,
  placeholder,
  className,
  showCounter = true,
}: LimitedTextFieldProps) {
  const length = value.length;
  const trimmedLength = value.trim().length;
  const atMax = length >= maxLength;
  const belowMin =
    minLength !== undefined && trimmedLength > 0 && trimmedLength < minLength;

  return (
    <div className="space-y-1">
      <input
        className={
          className ??
          'w-full rounded-lg border border-border bg-background px-3 py-2 text-sm'
        }
        placeholder={placeholder}
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
      {showCounter && (
        <p
          className={cn(
            'text-xs',
            atMax ? 'text-amber-600' : belowMin ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {length}/{maxLength}
          {belowMin && minLength !== undefined ? ` · At least ${minLength} characters` : ''}
          {atMax ? ' · Maximum length reached' : ''}
        </p>
      )}
    </div>
  );
}
