import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { profileApi, assetsApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { FadeIn } from '@/components/primitives/Motion';
import { RetailerProfileAccountPanel } from '@/components/retailer/profile/RetailerProfileAccountPanel';
import { RetailerProfileHeader } from '@/components/retailer/profile/RetailerProfileHeader';
import { RetailerProfileStorePanel } from '@/components/retailer/profile/RetailerProfileStorePanel';
import { resolveLogoUrl } from '@/utils/resolveLogoUrl';
import { resolveRetailerLogo } from '@/utils/storeLogo';
import { toast } from '@/components/ui/use-toast';
import { getErrorMessage } from '@/services/api';
import {
  addressFormFromEntity,
  addressFormToPayload,
  addressFormsEqual,
  hasAnyAddress,
  type AddressFormValues,
} from '@/lib/address';
import {
  addressValidationMessage,
  optionalRetailerNameValidationMessage,
  storeNameValidationMessage,
} from '@/lib/retailerFieldLimits';
import { phoneDigitsOnly, phoneValidationMessage } from '@/lib/phone';
import { brandCompletenessPercent } from '@/lib/retailerDashboard';

export default function RetailerProfilePage() {
  const queryClient = useQueryClient();
  const authUser = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [localLogoPreview, setLocalLogoPreview] = useState<string | null>(null);
  const localPreviewRef = useRef<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [formStoreName, setFormStoreName] = useState(() => authUser?.retailer?.storeName ?? '');
  const [formRetailerName, setFormRetailerName] = useState(
    () => authUser?.retailer?.retailerName ?? '',
  );
  const [formAddress, setFormAddress] = useState<AddressFormValues>(() =>
    addressFormFromEntity(authUser?.retailer),
  );
  const [formPhone, setFormPhone] = useState(() => authUser?.retailer?.phone ?? '');
  const [savedSnapshot, setSavedSnapshot] = useState({
    storeName: authUser?.retailer?.storeName ?? '',
    retailerName: authUser?.retailer?.retailerName ?? '',
    address: addressFormFromEntity(authUser?.retailer),
    phone: authUser?.retailer?.phone ?? '',
  });

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => (await profileApi.get()).data.data,
  });

  const retailer = profile?.retailer ?? authUser?.retailer;

  const syncFormFromRetailer = (r: NonNullable<typeof retailer>) => {
    const next = {
      storeName: r.storeName ?? '',
      retailerName: r.retailerName ?? '',
      address: addressFormFromEntity(r),
      phone: r.phone ?? '',
    };
    setFormStoreName(next.storeName);
    setFormRetailerName(next.retailerName);
    setFormAddress(next.address);
    setFormPhone(next.phone);
    setSavedSnapshot(next);
    if (r.logo) setLogoPreview(resolveLogoUrl(r.logo));
  };

  const username =
    authUser?.role === 'RETAILER'
      ? (authUser.username ?? profile?.username ?? '')
      : (profile?.username ?? authUser?.username ?? '');

  useEffect(() => {
    if (profile?.retailer) syncFormFromRetailer(profile.retailer);
  }, [profile?.retailer?.id]);

  useEffect(() => {
    return () => {
      if (localPreviewRef.current?.startsWith('blob:')) {
        URL.revokeObjectURL(localPreviewRef.current);
      }
    };
  }, []);

  const refreshProfile = async () => {
    const updated = (await profileApi.get()).data.data;
    setUser(updated);
    if (updated.retailer) syncFormFromRetailer(updated.retailer);
    await queryClient.invalidateQueries({ queryKey: ['profile'] });
  };

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => profileApi.update(data),
    onSuccess: async () => {
      await refreshProfile();
      toast({ title: 'Profile saved' });
    },
    onError: (err) =>
      toast({ title: 'Could not save', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const handleSave = () => {
    const storeErr = storeNameValidationMessage(formStoreName);
    if (storeErr) {
      toast({ title: storeErr, variant: 'destructive' });
      return;
    }
    const retailerErr = optionalRetailerNameValidationMessage(formRetailerName);
    if (retailerErr) {
      toast({ title: retailerErr, variant: 'destructive' });
      return;
    }
    const addrErr = addressValidationMessage(formAddress);
    if (addrErr) {
      toast({ title: addrErr, variant: 'destructive' });
      return;
    }
    const phoneDigits = phoneDigitsOnly(formPhone);
    const phoneErr = phoneValidationMessage(phoneDigits);
    if (phoneErr) {
      toast({ title: phoneErr, variant: 'destructive' });
      return;
    }
    updateMutation.mutate({
      storeName: formStoreName.trim(),
      retailerName: formRetailerName.trim(),
      phone: phoneDigits,
      ...addressFormToPayload(formAddress),
    } as Record<string, unknown>);
  };

  const setLocalPreviewFromFile = (file: File) => {
    if (localPreviewRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(localPreviewRef.current);
    }
    const blobUrl = URL.createObjectURL(file);
    localPreviewRef.current = blobUrl;
    setLocalLogoPreview(blobUrl);
  };

  const handleLogoUpload = async (file: File) => {
    setLocalPreviewFromFile(file);
    setUploadingLogo(true);
    try {
      const res = await assetsApi.uploadLogo(file);
      const url = res.data.data?.url;
      if (url) {
        setLogoPreview(resolveLogoUrl(url) ?? url);
        if (localPreviewRef.current?.startsWith('blob:')) {
          URL.revokeObjectURL(localPreviewRef.current);
          localPreviewRef.current = null;
          setLocalLogoPreview(null);
        }
      }
      await refreshProfile();
      toast({ title: 'Logo updated' });
    } catch (err) {
      toast({ title: 'Failed', description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setUploadingLogo(false);
    }
  };

  const displayStoreName = formStoreName || retailer?.storeName || '';
  const storeLogo =
    logoPreview ??
    localLogoPreview ??
    resolveRetailerLogo(retailer?.logo ?? null, displayStoreName);
  const hasUploadedLogo = Boolean(logoPreview ?? localLogoPreview ?? retailer?.logo);

  const isDirty =
    formStoreName !== savedSnapshot.storeName ||
    formRetailerName !== savedSnapshot.retailerName ||
    !addressFormsEqual(formAddress, savedSnapshot.address) ||
    formPhone !== savedSnapshot.phone;

  const brandChecks = useMemo(
    () => [
      Boolean(hasUploadedLogo),
      Boolean(formStoreName.trim()),
      hasAnyAddress(formAddress),
      Boolean(formPhone.trim()),
    ],
    [hasUploadedLogo, formStoreName, formAddress, formPhone],
  );
  const completeness = brandCompletenessPercent(
    brandChecks.filter(Boolean).length,
    brandChecks.length,
  );

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-8">
      <FadeIn>
        <RetailerProfileHeader
          storeName={displayStoreName}
          storeLogo={storeLogo}
          username={username}
          status={retailer?.status}
          manufacturerName={retailer?.manufacturer?.companyName}
          completeness={completeness}
          isDirty={isDirty}
          isSaving={updateMutation.isPending}
          onSave={handleSave}
        />
      </FadeIn>

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <RetailerProfileStorePanel
          storeName={displayStoreName}
          logoUrl={storeLogo}
          hasUploadedLogo={hasUploadedLogo}
          uploadingLogo={uploadingLogo}
          formStoreName={formStoreName}
          formRetailerName={formRetailerName}
          formAddress={formAddress}
          formPhone={formPhone}
          profileLoading={profileLoading}
          onStoreNameChange={setFormStoreName}
          onRetailerNameChange={setFormRetailerName}
          onAddressChange={setFormAddress}
          onPhoneChange={setFormPhone}
          onLogoFile={handleLogoUpload}
        />
        <RetailerProfileAccountPanel
          username={username}
          status={retailer?.status}
          manufacturerName={retailer?.manufacturer?.companyName}
        />
      </div>
    </div>
  );
}
