import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { User, Palette, ZoomIn, Loader2, Plus, Star, Trash2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { profileApi, assetsApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { getErrorMessage } from '@/services/api';
import { LogoDisplay } from '@/components/primitives/LogoDisplay';
import { MockLogoBox } from '@/components/primitives/MockLogoBox';
import { LOGO_PLACEHOLDER_SLOTS } from '@/design-system/logoPlaceholders';
import { cn } from '@/lib/utils';
import { SkeletonLogoGrid } from '@/components/primitives/SkeletonLayouts';
import { AddressFields } from '@/components/address/AddressFields';
import {
  addressFormFromEntity,
  addressFormToPayload,
  EMPTY_ADDRESS_FORM,
  type AddressFormValues,
} from '@/lib/address';
import { phoneDigitsOnly, phoneValidationMessage } from '@/lib/phone';
import type { BrandLogo, Role } from '@/types';
import { isPlatformRole } from '@/types';
import { RetailerSecuritySection } from '@/components/security/RetailerSecuritySection';

const MAX_BRAND_LOGOS = 3;

const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  SUPPORT: 'Support',
  MANUFACTURER: 'Manufacturer',
  RETAILER: 'Retailer',
};

const tabs = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'brand', label: 'Brand Assets', icon: Palette },
];

export default function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('profile');
  const [previewLogo, setPreviewLogo] = useState<BrandLogo | null>(null);
  const [addressForm, setAddressForm] = useState<AddressFormValues>(EMPTY_ADDRESS_FORM);
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['profile', 'brand'].includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => (await profileApi.get()).data.data,
  });

  const isManufacturerUser = user?.role === 'MANUFACTURER';
  const isPlatformAdmin = user?.role ? isPlatformRole(user.role) : false;
  const hasManufacturerProfile = Boolean(profile?.manufacturer);
  const showCompanyProfile = isManufacturerUser || hasManufacturerProfile;
  const showBrandAssetsTab = showCompanyProfile;

  useEffect(() => {
    if (activeTab === 'brand' && !showBrandAssetsTab) {
      setActiveTab('profile');
      setSearchParams({ tab: 'profile' }, { replace: true });
    }
  }, [activeTab, showBrandAssetsTab, setSearchParams]);

  useEffect(() => {
    if (profile?.manufacturer) {
      setAddressForm(addressFormFromEntity(profile.manufacturer));
    }
  }, [profile?.manufacturer?.id]);

  const { data: brandLogos = [], isLoading: logosLoading } = useQuery({
    queryKey: ['brand-logos'],
    queryFn: async () => (await assetsApi.getBrandLogos()).data.data,
    enabled: activeTab === 'brand' && showBrandAssetsTab,
  });

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => profileApi.update(data),
    onSuccess: async () => {
      const updated = (await profileApi.get()).data.data;
      setUser(updated);
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast({ title: 'Settings saved' });
    },
    onError: (err) => toast({ title: 'Error', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => assetsApi.uploadBrandLogo(file),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['brand-logos'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      const updated = (await profileApi.get()).data.data;
      setUser(updated);
      toast({ title: 'Logo added' });
    },
    onError: (err) => toast({ title: 'Upload failed', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (logoId: string) => assetsApi.deleteBrandLogo(logoId),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['brand-logos'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      const updated = (await profileApi.get()).data.data;
      setUser(updated);
      toast({ title: 'Logo removed' });
    },
    onError: (err) => toast({ title: 'Delete failed', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const primaryMutation = useMutation({
    mutationFn: (logoId: string) => assetsApi.setPrimaryBrandLogo(logoId),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['brand-logos'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      const updated = (await profileApi.get()).data.data;
      setUser(updated);
      toast({ title: 'Primary logo updated' });
    },
    onError: (err) => toast({ title: 'Update failed', description: getErrorMessage(err), variant: 'destructive' }),
  });

  return (
    <div className="space-y-8">
      <FadeIn>
        <h2 className="text-2xl font-semibold tracking-tight">Profile</h2>
        <p className="mt-1 text-muted-foreground">
          {showCompanyProfile
            ? 'Manage your workspace, brand, and integrations.'
            : 'Manage your account and security settings.'}
        </p>
      </FadeIn>

      <div className="flex flex-col gap-8 lg:flex-row">
        <FadeIn delay={0.05} className="lg:w-56 shrink-0">
          <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
            {tabs.filter(({ id }) => id !== 'brand' || showBrandAssetsTab).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setSearchParams({ tab: id });
                }}
                className={`relative flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  activeTab === id ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {activeTab === id && (
                  <motion.div
                    layoutId="settings-tab"
                    className="absolute inset-0 rounded-xl bg-primary/10"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <Icon className="relative h-4 w-4" />
                <span className="relative">{label}</span>
              </button>
            ))}
          </nav>
        </FadeIn>

        <FadeIn delay={0.1} className="min-w-0 flex-1">
          <Surface padding="lg">
            {activeTab === 'profile' && showCompanyProfile && (
              <div className="max-w-lg space-y-6">
                <div>
                  <h3 className="font-semibold">Company profile</h3>
                  <p className="text-sm text-muted-foreground">Used in co-branded template generation.</p>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium">Company name</label>
                    <Input defaultValue={profile?.manufacturer?.companyName} id="companyName" />
                  </div>
                  <AddressFields values={addressForm} onChange={setAddressForm} />
                  <div>
                    <label className="mb-2 block text-sm font-medium">Phone</label>
                    <Input
                      defaultValue={profile?.manufacturer?.phone || ''}
                      id="phone"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10-digit mobile number"
                    />
                  </div>
                  <Button
                    onClick={() => {
                      const companyName = (document.getElementById('companyName') as HTMLInputElement)?.value;
                      const phoneRaw = (document.getElementById('phone') as HTMLInputElement)?.value;
                      const phoneDigits = phoneDigitsOnly(phoneRaw);
                      const phoneErr = phoneValidationMessage(phoneDigits);
                      if (phoneErr) {
                        toast({ title: phoneErr, variant: 'destructive' });
                        return;
                      }
                      updateMutation.mutate({
                        companyName,
                        phone: phoneDigits,
                        ...addressFormToPayload(addressForm),
                      });
                    }}
                  >
                    Save changes
                  </Button>
                </div>
              </div>
            )}
            {activeTab === 'profile' && !showCompanyProfile && isPlatformAdmin && (
              <PlatformAdminProfilePanel
                username={profile?.username ?? user?.username ?? ''}
                role={user?.role ?? 'ADMIN'}
              />
            )}
            {activeTab === 'brand' && (
              <BrandAssetsPanel
                companyName={profile?.manufacturer?.companyName}
                logos={brandLogos}
                loading={logosLoading}
                uploading={uploadMutation.isPending}
                onPreview={setPreviewLogo}
                onUpload={(file) => uploadMutation.mutate(file)}
                onDelete={(logoId) => deleteMutation.mutate(logoId)}
                onSetPrimary={(logoId) => primaryMutation.mutate(logoId)}
              />
            )}
          </Surface>
        </FadeIn>
      </div>

      <Dialog open={Boolean(previewLogo)} onOpenChange={(open) => !open && setPreviewLogo(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{previewLogo?.name ?? 'Logo preview'}</DialogTitle>
            <DialogDescription>Full-size preview of your brand logo.</DialogDescription>
          </DialogHeader>
          <div className="flex min-h-[12rem] max-h-[min(70vh,28rem)] w-full items-center justify-center rounded-xl border border-border/60 bg-[repeating-conic-gradient(hsl(var(--muted)/0.35)_0%_25%,transparent_0%_50%)] bg-[length:16px_16px] p-6">
            {previewLogo ? (
              <LogoDisplay
                src={previewLogo.url}
                label={previewLogo.name.slice(0, 2).toUpperCase() || 'LG'}
                alt={previewLogo.name}
                layout="intrinsic"
                className="max-h-[min(65vh,26rem)] max-w-full"
              />
            ) : (
              <p className="text-sm text-muted-foreground">No logo to preview</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PlatformAdminProfilePanel({ username, role }: { username: string; role: Role }) {
  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h3 className="font-semibold">Account</h3>
        <p className="text-sm text-muted-foreground">
          Platform admin accounts manage manufacturers and retailers from the dashboard. Company and brand
          settings are configured on each manufacturer account.
        </p>
      </div>
      <div className="space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium">Username</label>
          <Input value={username} readOnly disabled />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium">Role</label>
          <Input value={ROLE_LABELS[role]} readOnly disabled />
        </div>
      </div>
      <div className="border-t border-border/50 pt-4">
        <h3 className="mb-4 font-semibold">Security</h3>
        <RetailerSecuritySection embedded />
      </div>
    </div>
  );
}

function BrandAssetsPanel({
  companyName,
  logos,
  loading,
  uploading,
  onPreview,
  onUpload,
  onDelete,
  onSetPrimary,
}: {
  companyName?: string;
  logos: BrandLogo[];
  loading: boolean;
  uploading: boolean;
  onPreview: (logo: BrandLogo) => void;
  onUpload: (file: File) => void;
  onDelete: (logoId: string) => void;
  onSetPrimary: (logoId: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canAddMore = logos.length < MAX_BRAND_LOGOS;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">Brand assets</h3>
          <p className="text-sm text-muted-foreground">
            Upload up to {MAX_BRAND_LOGOS} logos. Pick which one to use on each manufacturer logo slot in templates.
          </p>
        </div>
        {canAddMore && (
          <Button
            type="button"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            <Plus className="h-4 w-4" />
            {uploading ? 'Uploading…' : 'Add logo'}
          </Button>
        )}
      </div>

      {loading ? (
        <SkeletonLogoGrid count={3} />
      ) : logos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/70 bg-background/20 px-6 py-14 text-center">
          <MockLogoBox
            label={companyName?.slice(0, 2).toUpperCase() || 'BR'}
            className={cn(LOGO_PLACEHOLDER_SLOTS.settingsEmpty.className, 'rounded-2xl text-sm')}
          />
          <p className="mt-4 text-sm font-medium">No logos uploaded yet</p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Add your primary brand logo and optional alternates for different template styles.
          </p>
          <Button type="button" className="mt-5" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            <Plus className="h-4 w-4" />
            {uploading ? 'Uploading…' : 'Add first logo'}
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {logos.map((logo) => (
            <div
              key={logo.id}
              className="overflow-hidden rounded-xl border border-border/60 bg-background/30"
            >
              <button
                type="button"
                onClick={() => onPreview(logo)}
                className="group relative flex min-h-32 max-h-52 w-full items-center justify-center bg-[repeating-conic-gradient(hsl(var(--muted)/0.3)_0%_25%,transparent_0%_50%)] bg-[length:14px_14px] p-4"
              >
                <LogoDisplay
                  src={logo.url}
                  label={logo.name.slice(0, 2).toUpperCase() || 'LG'}
                  alt={logo.name}
                  layout="intrinsic"
                  className="max-h-44 max-w-full transition-transform group-hover:scale-[1.02]"
                />
                <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg bg-background/90 px-2.5 py-1 text-xs font-medium text-muted-foreground opacity-0 shadow-sm backdrop-blur transition-opacity group-hover:opacity-100">
                  <ZoomIn className="h-3.5 w-3.5" />
                  Preview
                </span>
              </button>
              <div className="space-y-3 border-t border-border/50 px-4 py-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{logo.name}</p>
                    {logo.isPrimary ? (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                        <Star className="h-3 w-3 fill-current" />
                        Primary
                      </span>
                    ) : (
                      <p className="mt-1 text-xs text-muted-foreground">Alternate logo</p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!logo.isPrimary && (
                    <Button type="button" variant="outline" size="sm" onClick={() => onSetPrimary(logo.id)}>
                      Set primary
                    </Button>
                  )}
                  <Button type="button" variant="outline" size="sm" onClick={() => onPreview(logo)}>
                    Preview
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => onDelete(logo.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
              </div>
            </div>
          ))}

          {canAddMore && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className={cn(
                'flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/70 bg-background/20 p-6 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground',
                uploading && 'pointer-events-none opacity-60',
              )}
            >
              {uploading ? (
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              ) : (
                <>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Plus className="h-5 w-5" />
                  </div>
                  <span>Add logo ({logos.length}/{MAX_BRAND_LOGOS})</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(file);
          e.target.value = '';
        }}
      />
    </div>
  );
}
