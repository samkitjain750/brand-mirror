import { Building2 } from 'lucide-react';
import { Input } from '@/components/primitives/Input';
import {
  RETAILER_NAME_MAX,
  optionalRetailerNameValidationMessage,
  retailerNameValidationMessage,
} from '@/lib/retailerFieldLimits';
import { cn } from '@/lib/utils';

type RetailerNameFieldProps = {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
  showIcon?: boolean;
  /** When true, empty value is allowed (preview / optional forms). */
  optional?: boolean;
};

export function RetailerNameField({
  value,
  onChange,
  label = 'Retailer name',
  hint,
  placeholder = 'Business or retailer name',
  disabled = false,
  compact = false,
  className,
  showIcon = true,
  optional = false,
}: RetailerNameFieldProps) {
  const validation = optional
    ? optionalRetailerNameValidationMessage(value)
    : retailerNameValidationMessage(value);

  return (
    <div className={cn('space-y-1', className)}>
      {label ? (
        <label
          className={cn(
            'block font-medium text-foreground',
            compact ? 'mb-1 text-[11px] text-muted-foreground' : 'mb-1.5 text-sm',
          )}
        >
          {label}
        </label>
      ) : null}
      {hint && !compact && label ? <p className="mb-1.5 text-xs text-muted-foreground">{hint}</p> : null}
      <div className="relative">
        {showIcon && (
          <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        )}
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={RETAILER_NAME_MAX}
          placeholder={disabled ? 'Loading…' : placeholder}
          disabled={disabled}
          className={cn(
            compact ? 'h-8 text-xs bg-background/50' : 'h-10 bg-background/50',
            showIcon && 'pl-9',
          )}
        />
      </div>
      <p
        className={cn(
          'text-xs',
          validation ? 'text-destructive' : value.length >= RETAILER_NAME_MAX ? 'text-amber-600' : 'text-muted-foreground',
        )}
      >
        {validation ?? `${value.length}/${RETAILER_NAME_MAX}`}
      </p>
    </div>
  );
}
