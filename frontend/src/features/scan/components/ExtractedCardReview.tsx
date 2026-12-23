import { Input } from '@/components/primitives/Input';
import { Surface } from '@/components/primitives/Surface';
import type { ScannedCardData } from '@/features/scan/types';

type ExtractedCardReviewProps = {
  data: ScannedCardData;
  onChange: (patch: Partial<ScannedCardData>) => void;
};

function Field({
  label,
  value,
  onChange,
  placeholder,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function ExtractedCardReview({ data, onChange }: ExtractedCardReviewProps) {
  const syncContactName = (patch: Partial<ScannedCardData>) => {
    const firstName = patch.firstName ?? data.firstName;
    const lastName = patch.lastName ?? data.lastName;
    onChange({
      ...patch,
      retailerName: `${firstName} ${lastName}`.trim(),
    });
  };

  return (
    <Surface className="space-y-4 p-4 sm:p-5">
      <div>
        <h2 className="text-base font-semibold">Basic information</h2>
        <p className="text-xs text-muted-foreground">Review and correct anything the scanner missed.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="First name"
          value={data.firstName}
          onChange={(firstName) => syncContactName({ firstName })}
        />
        <Field
          label="Last name"
          value={data.lastName}
          onChange={(lastName) => syncContactName({ lastName })}
        />
        <Field
          label="Designation"
          value={data.designation}
          onChange={(designation) => onChange({ designation })}
          placeholder="Director, Owner, Manager…"
        />
        <Field
          label="Store name *"
          value={data.storeName}
          onChange={(storeName) => onChange({ storeName })}
        />
        <Field label="Mobile number" value={data.phone} onChange={(phone) => onChange({ phone })} />
        <Field label="Email" value={data.email} onChange={(email) => onChange({ email })} />
        <Field label="Website" value={data.website} onChange={(website) => onChange({ website })} />
        <Field
          label="Instagram handle"
          value={data.instagramHandle}
          onChange={(instagramHandle) => onChange({ instagramHandle })}
          placeholder="without @"
        />
        <Field label="Phone 2" value={data.phone2} onChange={(phone2) => onChange({ phone2 })} />
      </div>
      <Field
        label="Address"
        value={data.address}
        onChange={(address) => onChange({ address })}
        placeholder="Street, area, pincode"
      />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Field label="City" value={data.city} onChange={(city) => onChange({ city })} />
        <Field label="State" value={data.state} onChange={(state) => onChange({ state })} />
        <Field label="Country" value={data.country} onChange={(country) => onChange({ country })} className="col-span-2 sm:col-span-1" />
      </div>
    </Surface>
  );
}

export function validateBasicInfo(data: ScannedCardData): string | null {
  if (!data.storeName.trim()) return 'Store name is required';
  return null;
}
