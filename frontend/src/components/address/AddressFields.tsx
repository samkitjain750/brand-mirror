import { MapPin } from 'lucide-react';
import { Input } from '@/components/primitives/Input';
import {
  ADDRESS_FIELD_LIMITS,
  type AddressFormValues,
} from '@/lib/address';
import { cn } from '@/lib/utils';

type AddressFieldKey = keyof AddressFormValues;

const FIELDS: { key: AddressFieldKey; label: string; placeholder: string }[] = [
  { key: 'addressLine1', label: 'Address line 1', placeholder: 'Street, building, area' },
  { key: 'city', label: 'City', placeholder: 'City' },
  { key: 'state', label: 'State', placeholder: 'State' },
  { key: 'pincode', label: 'Pincode', placeholder: 'PIN / ZIP code' },
];

export function AddressFields({
  values,
  onChange,
  disabled = false,
  className,
  showIconOnFirst = true,
  compact = false,
}: {
  values: AddressFormValues;
  onChange: (next: AddressFormValues) => void;
  disabled?: boolean;
  className?: string;
  showIconOnFirst?: boolean;
  compact?: boolean;
}) {
  const setField = (key: AddressFieldKey, value: string) => {
    onChange({ ...values, [key]: value });
  };

  return (
    <div className={cn(compact ? cn('grid gap-2', className) : cn('space-y-3', className))}>
      {FIELDS.map(({ key, label, placeholder }, index) => (
        <div key={key}>
          <label
            className={cn(
              'block font-medium text-muted-foreground',
              compact ? 'mb-1 text-[11px]' : 'mb-1.5 text-sm',
            )}
          >
            {label}
          </label>
          <div className="relative">
            {showIconOnFirst && index === 0 && (
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            )}
            <Input
              value={values[key]}
              onChange={(e) => setField(key, e.target.value)}
              maxLength={ADDRESS_FIELD_LIMITS[key]}
              placeholder={disabled ? 'Loading…' : placeholder}
              disabled={disabled}
              className={cn(
                compact ? 'h-8 text-xs bg-background/50' : 'h-10 bg-background/50',
                showIconOnFirst && index === 0 && 'pl-9',
              )}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
