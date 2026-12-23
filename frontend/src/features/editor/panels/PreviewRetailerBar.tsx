import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Input } from '@/components/primitives/Input';
import { AddressFields } from '@/components/address/AddressFields';
import { RetailerNameField } from '@/components/retailers/RetailerNameField';
import { StoreNameField } from '@/components/retailers/StoreNameField';
import type { AddressFormValues } from '@/lib/address';
import type { Retailer } from '@/types';
import { cn } from '@/lib/utils';

export type PreviewRetailerState = {
  storeName: string;
  retailerName: string;
  phone: string;
  logo: string | null;
} & AddressFormValues;

interface PreviewRetailerBarProps {
  retailers: Retailer[];
  selectedRetailerId: string;
  previewRetailer: PreviewRetailerState;
  selectedRetailer?: Retailer;
  onSelectRetailerId: (id: string) => void;
  onApplyRetailer: (retailer?: Retailer) => void;
  onPreviewRetailerChange: React.Dispatch<React.SetStateAction<PreviewRetailerState>>;
}

export function PreviewRetailerBar({
  retailers,
  selectedRetailerId,
  previewRetailer,
  selectedRetailer,
  onSelectRetailerId,
  onApplyRetailer,
  onPreviewRetailerChange,
}: PreviewRetailerBarProps) {
  const [expanded, setExpanded] = useState(true);

  const setAddress = (address: AddressFormValues) => {
    onPreviewRetailerChange((prev) => ({ ...prev, ...address }));
  };

  const displayLabel =
    previewRetailer.storeName ||
    previewRetailer.retailerName ||
    'Custom details';

  return (
    <div className="shrink-0 border-b border-border/60 bg-surface/95">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/30"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
      >
        <div className="min-w-0">
          <p className="text-xs font-medium text-foreground">Preview retailer</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {displayLabel}
            {selectedRetailer ? ` · logo from ${selectedRetailer.storeName}` : ''}
          </p>
        </div>
        <ChevronDown
          className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', expanded && 'rotate-180')}
        />
      </button>

      {expanded && (
        <div className="space-y-2 border-t border-border/40 px-3 pb-3 pt-2">
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] text-muted-foreground">Retailer source</label>
              <select
                className="h-8 w-full rounded-lg border border-border bg-background pl-3 pr-8 text-xs"
                value={selectedRetailerId}
                onChange={(e) => {
                  const id = e.target.value;
                  onSelectRetailerId(id);
                  if (id === 'custom') {
                    onApplyRetailer(undefined);
                    return;
                  }
                  onApplyRetailer(retailers.find((r) => r.id === id));
                }}
              >
                <option value="custom">Custom details</option>
                {retailers.map((retailer) => (
                  <option key={retailer.id} value={retailer.id}>
                    {retailer.storeName}
                  </option>
                ))}
              </select>
            </div>
            <StoreNameField
              value={previewRetailer.storeName}
              onChange={(storeName) => onPreviewRetailerChange((prev) => ({ ...prev, storeName }))}
              compact
              showIcon={false}
            />
            <RetailerNameField
              value={previewRetailer.retailerName}
              onChange={(retailerName) => onPreviewRetailerChange((prev) => ({ ...prev, retailerName }))}
              compact
              showIcon={false}
              optional
            />
            <div>
              <label className="mb-1 block text-[11px] text-muted-foreground">Retailer phone</label>
              <Input
                value={previewRetailer.phone}
                onChange={(e) => onPreviewRetailerChange((prev) => ({ ...prev, phone: e.target.value }))}
                className="h-8 text-xs"
              />
            </div>
          </div>

          <div>
            <p className="mb-1 text-[11px] text-muted-foreground">Retailer address</p>
            <AddressFields
              values={previewRetailer}
              onChange={setAddress}
              showIconOnFirst={false}
              compact
              className="sm:grid-cols-2 xl:grid-cols-4"
            />
          </div>
        </div>
      )}
    </div>
  );
}
