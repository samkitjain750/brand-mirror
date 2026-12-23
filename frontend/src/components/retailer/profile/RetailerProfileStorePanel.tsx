import { motion } from 'framer-motion';
import { Phone } from 'lucide-react';
import { AddressFields } from '@/components/address/AddressFields';
import { RetailerNameField } from '@/components/retailers/RetailerNameField';
import { StoreNameField } from '@/components/retailers/StoreNameField';
import { PHONE_DIGIT_LENGTH, stripPhoneInput } from '@/lib/phone';
import type { AddressFormValues } from '@/lib/address';
import { Input } from '@/components/primitives/Input';
import { SkeletonFormBlock } from '@/components/primitives/SkeletonLayouts';
import { RetailerProfileFieldCard } from './RetailerProfileFieldCard';
import { RetailerProfileLogoUpload } from './RetailerProfileLogoUpload';
import { profileSectionSubtitle, profileSectionTitle } from './profileStyles';

export function RetailerProfileStorePanel({
  storeName,
  logoUrl,
  hasUploadedLogo,
  uploadingLogo,
  formStoreName,
  formRetailerName,
  formAddress,
  formPhone,
  profileLoading,
  onStoreNameChange,
  onRetailerNameChange,
  onAddressChange,
  onPhoneChange,
  onLogoFile,
}: {
  storeName: string;
  logoUrl: string | null;
  hasUploadedLogo: boolean;
  uploadingLogo: boolean;
  formStoreName: string;
  formRetailerName: string;
  formAddress: AddressFormValues;
  formPhone: string;
  profileLoading: boolean;
  onStoreNameChange: (v: string) => void;
  onRetailerNameChange: (v: string) => void;
  onAddressChange: (v: AddressFormValues) => void;
  onPhoneChange: (v: string) => void;
  onLogoFile: (file: File) => void;
}) {
  return (
    <motion.div
      id="store-information"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.03 }}
      className="space-y-4"
    >
      <div>
        <h2 className={profileSectionTitle}>Store information</h2>
        <p className={profileSectionSubtitle}>Details printed on co-branded creatives</p>
      </div>

      <RetailerProfileLogoUpload
        storeName={storeName}
        logoUrl={logoUrl}
        hasUploadedLogo={hasUploadedLogo}
        uploading={uploadingLogo}
        onFileSelect={onLogoFile}
      />

      {profileLoading ? (
        <SkeletonFormBlock fields={4} />
      ) : (
      <div className="grid gap-3">
        <RetailerProfileFieldCard label="Store name" hint="Your shop or outlet name on creatives">
          <StoreNameField
            value={formStoreName}
            onChange={onStoreNameChange}
            label=""
            disabled={profileLoading}
            placeholder={profileLoading ? 'Loading…' : 'Your store name'}
            showIcon
          />
        </RetailerProfileFieldCard>

        <RetailerProfileFieldCard
          label="Retailer name"
          hint="Business or proprietor name (optional; used for {{retailer_name}})"
        >
          <RetailerNameField
            value={formRetailerName}
            onChange={onRetailerNameChange}
            label=""
            disabled={profileLoading}
            placeholder={profileLoading ? 'Loading…' : 'Business or retailer name'}
            showIcon
          />
        </RetailerProfileFieldCard>

        <RetailerProfileFieldCard label="Address" hint="Shown on printed materials">
          <AddressFields
            values={formAddress}
            onChange={onAddressChange}
            disabled={profileLoading}
            showIconOnFirst
          />
        </RetailerProfileFieldCard>

        <RetailerProfileFieldCard label="Phone" hint="Account recovery and creative footer">
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              maxLength={PHONE_DIGIT_LENGTH}
              value={formPhone}
              onChange={(e) => onPhoneChange(stripPhoneInput(e.target.value))}
              placeholder={profileLoading ? 'Loading…' : '10-digit mobile number'}
              disabled={profileLoading}
              className="h-10 bg-background/50 pl-9"
            />
          </div>
        </RetailerProfileFieldCard>
      </div>
      )}
    </motion.div>
  );
}
