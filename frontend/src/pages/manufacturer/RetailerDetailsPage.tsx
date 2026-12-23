import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Store,
  Building2,
  Phone,
  Mail,
  MapPin,
  Activity,
  TrendingUp,
  Download,
  Share2,
  Pencil,
  Ban,
} from 'lucide-react';
import { retailersApi } from '@/services';
import { getErrorMessage } from '@/services/api';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface, Badge } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { toast } from '@/components/ui/use-toast';
import { formatUserEmail, isPlaceholderRetailerEmail } from '@/utils/userEmail';
import { StoreLogo } from '@/components/retailers/StoreLogo';
import {
  PHONE_DIGIT_LENGTH,
  phoneDigitsOnly,
  phoneValidationMessage,
  stripPhoneInput,
} from '@/lib/phone';
import { AddressFields } from '@/components/address/AddressFields';
import {
  addressFormFromEntity,
  addressFormToPayload,
  formatFullAddress,
  type AddressFormValues,
} from '@/lib/address';
import {
  RETAILER_NAME_MAX,
  RETAILER_STORE_NAME_MAX,
  addressValidationMessage,
  isAddressValid,
  isStoreNameValid,
  optionalRetailerNameValidationMessage,
  storeNameValidationMessage,
} from '@/lib/retailerFieldLimits';
import { cn } from '@/lib/utils';
import { SkeletonRetailerDetailPage } from '@/components/primitives/SkeletonLayouts';

type TrendMonths = 3 | 6 | 12;

type EditForm = {
  storeName: string;
  retailerName: string;
  username: string;
  email: string;
  phone: string;
  address: AddressFormValues;
};

export default function RetailerDetailsPage() {
  const navigate = useNavigate();
  const { retailerId } = useParams();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<EditForm>({
    storeName: '',
    retailerName: '',
    username: '',
    email: '',
    phone: '',
    address: addressFormFromEntity(null),
  });
  const [trendMonths, setTrendMonths] = useState<TrendMonths>(6);
  const [showDownloads, setShowDownloads] = useState(true);
  const [showShares, setShowShares] = useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ['retailer-analytics', retailerId],
    queryFn: async () => (await retailersApi.getAnalytics(retailerId!)).data.data,
    enabled: Boolean(retailerId),
  });

  const retailer = data?.retailer;

  const filteredMonthly = useMemo(() => {
    const rows = data?.monthly ?? [];
    return rows.slice(-trendMonths);
  }, [data?.monthly, trendMonths]);

  const downloadsSeries = filteredMonthly.map((m) => m.downloads);
  const sharesSeries = filteredMonthly.map((m) => m.shares);
  const monthLabels = filteredMonthly.map((m) => formatMonthLabel(m.month));

  const syncFormFromRetailer = () => {
    if (!retailer) return;
    setForm({
      storeName: retailer.storeName || '',
      retailerName: retailer.retailerName || '',
      username: retailer.user?.username || '',
      email: isPlaceholderRetailerEmail(retailer.user?.email) ? '' : retailer.user?.email || '',
      phone: retailer.phone || '',
      address: addressFormFromEntity(retailer),
    });
  };

  useEffect(() => {
    syncFormFromRetailer();
  }, [retailer]);

  const editMutation = useMutation<unknown, Error, Record<string, unknown>>({
    mutationFn: (payload) => retailersApi.update(retailerId!, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['retailer-analytics', retailerId] });
      queryClient.invalidateQueries({ queryKey: ['retailers'] });
      setIsEditing(false);
      toast({ title: 'Retailer updated' });
    },
    onError: (err) =>
      toast({ title: 'Failed to update retailer', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const statusMutation = useMutation({
    mutationFn: (status: 'ACTIVE' | 'HOLD') => retailersApi.update(retailerId!, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['retailer-analytics', retailerId] });
      queryClient.invalidateQueries({ queryKey: ['retailers'] });
      toast({ title: 'Retailer status updated' });
    },
    onError: (err) =>
      toast({ title: 'Failed to update status', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async () => (await retailersApi.resetPassword(retailerId!)).data.data,
    onSuccess: () => toast({ title: 'New password generated' }),
    onError: (err) =>
      toast({ title: 'Failed to reset password', description: getErrorMessage(err), variant: 'destructive' }),
  });

  if (isLoading) return <SkeletonRetailerDetailPage />;
  if (!retailer) return <p className="text-muted-foreground">Retailer not found.</p>;

  const totalDownloads = data?.totals.downloads ?? 0;
  const totalShares = data?.totals.shares ?? 0;
  const conversion = data?.totals.conversion ?? 0;
  const engagementScore = data?.totals.engagementScore ?? 0;

  const shareResetCredentialsOnWhatsapp = async () => {
    const res = await resetPasswordMutation.mutateAsync();
    const loginUrl = `${window.location.origin}/login`;
    const digits = (retailer.phone || '').replace(/\D/g, '');
    const text = `Brand Mirror Retailer Account\nStore: ${retailer.storeName}\nUsername: ${retailer.user?.username}\nPassword: ${res.password}\nLogin: ${loginUrl}`;
    const url = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const startEditing = () => {
    syncFormFromRetailer();
    setIsEditing(true);
  };

  const cancelEditing = () => {
    syncFormFromRetailer();
    setIsEditing(false);
  };

  const saveEditing = () => {
    const storeNameError = storeNameValidationMessage(form.storeName);
    if (storeNameError) {
      toast({ title: storeNameError, variant: 'destructive' });
      return;
    }
    const retailerNameError = optionalRetailerNameValidationMessage(form.retailerName);
    if (retailerNameError) {
      toast({ title: retailerNameError, variant: 'destructive' });
      return;
    }
    const addressError = addressValidationMessage(form.address);
    if (addressError) {
      toast({ title: addressError, variant: 'destructive' });
      return;
    }
    const phoneDigits = phoneDigitsOnly(form.phone);
    const phoneError = phoneValidationMessage(phoneDigits);
    if (phoneError) {
      toast({ title: phoneError, variant: 'destructive' });
      return;
    }
    editMutation.mutate({
      storeName: form.storeName.trim(),
      retailerName: form.retailerName.trim(),
      email: form.email.trim() || '',
      phone: phoneDigits || undefined,
      ...addressFormToPayload(form.address),
    });
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <FadeIn>
        <Button variant="ghost" size="sm" className="-ml-2 px-2 sm:ml-0 sm:px-3" onClick={() => navigate('/manufacturer/retailers')}>
          <ArrowLeft className="h-4 w-4" /> Back to retailers
        </Button>
      </FadeIn>

      <FadeIn delay={0.04}>
        <Surface padding="none" className="space-y-4 p-4 sm:space-y-5 sm:p-6">
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl ring-1 ring-border/60 sm:h-16 sm:w-16 sm:rounded-2xl">
                <StoreLogo storeName={retailer.storeName} logo={retailer.logo} className="rounded-xl sm:rounded-2xl" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-semibold leading-tight tracking-tight sm:text-2xl">
                  {isEditing ? form.storeName || 'Store name' : retailer.storeName}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">Retailer details and performance analysis.</p>
                <Badge variant={retailer.status === 'ACTIVE' ? 'success' : 'warning'} className="mt-2 sm:hidden">
                  {retailer.status}
                </Badge>
              </div>
              <Badge variant={retailer.status === 'ACTIVE' ? 'success' : 'warning'} className="hidden shrink-0 sm:inline-flex">
                {retailer.status}
              </Badge>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
              {!isEditing && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full justify-center sm:w-auto"
                    disabled={resetPasswordMutation.isPending}
                    onClick={() => void shareResetCredentialsOnWhatsapp()}
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span className="sm:hidden">WhatsApp</span>
                    <span className="hidden sm:inline">WhatsApp credentials</span>
                  </Button>
                  <Button size="sm" variant="outline" className="w-full justify-center sm:w-auto" onClick={startEditing}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                </>
              )}
              {isEditing && (
                <>
                  <Button size="sm" variant="ghost" className="w-full sm:w-auto" onClick={cancelEditing}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    className="w-full sm:w-auto"
                    disabled={
                      editMutation.isPending ||
                      !isStoreNameValid(form.storeName) ||
                      !isAddressValid(form.address) ||
                      Boolean(phoneValidationMessage(phoneDigitsOnly(form.phone)))
                    }
                    onClick={saveEditing}
                  >
                    {editMutation.isPending ? 'Saving...' : 'Save'}
                  </Button>
                </>
              )}
              <Button
                size="sm"
                variant="danger"
                className="w-full justify-center sm:w-auto"
                disabled={statusMutation.isPending || isEditing}
                onClick={() => statusMutation.mutate(retailer.status === 'ACTIVE' ? 'HOLD' : 'ACTIVE')}
              >
                <Ban className="h-3.5 w-3.5" />
                {retailer.status === 'ACTIVE' ? 'Disable' : 'Enable'}
              </Button>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
            <InfoField
              icon={Store}
              label="Store name"
              value={retailer.storeName || 'Not set'}
              editing={isEditing}
              editValue={form.storeName}
              onEditChange={(v) => setForm((prev) => ({ ...prev, storeName: v }))}
              placeholder="Store name"
              maxLength={RETAILER_STORE_NAME_MAX}
            />
            <InfoField
              icon={Building2}
              label="Retailer name"
              value={retailer.retailerName || 'Not set'}
              editing={isEditing}
              editValue={form.retailerName}
              onEditChange={(v) => setForm((prev) => ({ ...prev, retailerName: v }))}
              placeholder="Business or retailer name"
              maxLength={RETAILER_NAME_MAX}
            />
            <InfoField
              icon={Store}
              label="Username"
              value={retailer.user?.username || 'Not set'}
              editing={isEditing}
              editValue={form.username}
              onEditChange={() => {}}
              readOnly
              hint="Username cannot be changed"
            />
            <InfoField
              icon={Mail}
              label="Email"
              value={formatUserEmail(retailer.user?.email)}
              editing={isEditing}
              editValue={form.email}
              onEditChange={(v) => setForm((prev) => ({ ...prev, email: v }))}
              type="email"
              placeholder="you@store.com"
            />
            <InfoField
              icon={Phone}
              label="Phone"
              value={retailer.phone || 'Not set'}
              editing={isEditing}
              editValue={form.phone}
              onEditChange={(v) => setForm((prev) => ({ ...prev, phone: stripPhoneInput(v) }))}
              placeholder="10-digit mobile number"
              maxLength={PHONE_DIGIT_LENGTH}
              inputMode="numeric"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <MapPin className="h-4 w-4" />
              Address
            </div>
            {isEditing ? (
              <AddressFields
                values={form.address}
                onChange={(address) => setForm((prev) => ({ ...prev, address }))}
                showIconOnFirst={false}
              />
            ) : (
              <p className="text-sm text-foreground">
                {formatFullAddress(retailer) || 'Not set'}
              </p>
            )}
          </div>
        </Surface>
      </FadeIn>

      <FadeIn delay={0.08}>
        <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
          <Metric icon={Download} label="Total Downloads" value={totalDownloads} />
          <Metric icon={Share2} label="Total Shares" value={totalShares} />
          <Metric icon={Activity} label="Engagement Score" value={engagementScore} />
          <Metric icon={TrendingUp} label="Share Conversion" value={`${conversion}%`} />
        </div>
      </FadeIn>

      <FadeIn delay={0.12}>
        <Surface padding="none" className="p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h3 className="text-base font-semibold sm:text-lg">{trendMonths}-Month Trend Analysis</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Download and share patterns for this retailer over recent templates.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <select
                className="h-10 w-full rounded-lg border border-border/70 bg-background/40 pl-3 pr-10 text-sm text-muted-foreground sm:h-9 sm:min-w-[10rem] sm:w-auto"
                value={trendMonths}
                onChange={(e) => setTrendMonths(Number(e.target.value) as TrendMonths)}
              >
                <option value={3}>Last 3 months</option>
                <option value={6}>Last 6 months</option>
                <option value={12}>Last 12 months</option>
              </select>
              <div className="flex gap-2">
                <TrendToggleChip
                  active={showDownloads}
                  onClick={() => setShowDownloads((v) => !v)}
                  label="Downloads"
                  activeClass="border-blue-500/50 bg-blue-500/15 text-blue-300"
                  className="flex-1 sm:flex-none"
                />
                <TrendToggleChip
                  active={showShares}
                  onClick={() => setShowShares((v) => !v)}
                  label="Shares"
                  activeClass="border-violet-500/50 bg-violet-500/15 text-violet-300"
                  className="flex-1 sm:flex-none"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {showDownloads && (
              <TrendBar label="Downloads" values={downloadsSeries} labels={monthLabels} color="bg-blue-500" />
            )}
            {showShares && (
              <TrendBar label="Shares" values={sharesSeries} labels={monthLabels} color="bg-violet-500" />
            )}
            {!showDownloads && !showShares && (
              <p className="text-sm text-muted-foreground">Select at least one metric to display.</p>
            )}
          </div>
        </Surface>
      </FadeIn>
    </div>
  );
}

function Metric({ icon: Icon, label, value }: { icon: typeof Download; label: string; value: string | number }) {
  return (
    <Surface padding="sm" className="p-3 sm:p-4">
      <Icon className="h-4 w-4 text-primary" />
      <p className="mt-2 text-lg font-semibold leading-none sm:mt-3 sm:text-2xl">{value}</p>
      <p className="mt-1 text-[10px] leading-snug text-muted-foreground sm:text-xs">{label}</p>
    </Surface>
  );
}

function InfoField({
  icon: Icon,
  label,
  value,
  editing,
  editValue,
  onEditChange,
  readOnly = false,
  hint,
  type = 'text',
  placeholder,
  maxLength,
  inputMode,
}: {
  icon: typeof Store;
  label: string;
  value: string;
  editing: boolean;
  editValue: string;
  onEditChange: (value: string) => void;
  readOnly?: boolean;
  hint?: string;
  type?: string;
  placeholder?: string;
  maxLength?: number;
  inputMode?: 'numeric' | 'tel' | 'text';
}) {
  return (
    <div
      className={cn(
        'rounded-xl border px-3 py-2 transition sm:py-2.5',
        editing && !readOnly
          ? 'border-primary/40 bg-primary/5'
          : 'border-border/60 bg-background/30',
      )}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground sm:text-xs sm:normal-case sm:tracking-normal">
            {label}
          </p>
          {editing ? (
            <>
              <input
                type={type}
                readOnly={readOnly}
                disabled={readOnly}
                className={cn(
                  'mt-1.5 w-full rounded-md border border-border/70 bg-background px-2.5 py-1.5 text-sm',
                  readOnly && 'cursor-not-allowed opacity-70',
                )}
                value={editValue}
                placeholder={placeholder}
                maxLength={maxLength}
                inputMode={inputMode}
                onChange={(e) => onEditChange(e.target.value)}
              />
              {maxLength !== undefined && (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {editValue.length}/{maxLength}
                </p>
              )}
            </>
          ) : (
            <p className="mt-0.5 break-words text-sm leading-snug">{value}</p>
          )}
          {editing && hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
        </div>
      </div>
    </div>
  );
}

function TrendToggleChip({
  active,
  onClick,
  label,
  activeClass,
  className,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  activeClass: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'h-10 rounded-lg border px-3 text-sm transition sm:h-9',
        active ? activeClass : 'border-border/70 bg-background/40 text-muted-foreground hover:text-foreground',
        className,
      )}
    >
      {label}
    </button>
  );
}

function formatMonthLabel(month: string): string {
  if (/^\d{4}-\d{2}$/.test(month)) {
    const [year, mon] = month.split('-').map(Number);
    return new Date(year, mon - 1, 1).toLocaleDateString(undefined, { month: 'short' });
  }
  return month.slice(0, 3);
}

function TrendBar({
  label,
  values,
  labels,
  color,
}: {
  label: string;
  values: number[];
  labels: string[];
  color: string;
}) {
  if (!values.length) {
    return (
      <div>
        <p className="mb-2 text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">No activity yet.</p>
      </div>
    );
  }
  const max = Math.max(...values, 1);
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${values.length}, minmax(0, 1fr))` }}
      >
        {values.map((v, i) => (
          <div key={`${label}-${labels[i] ?? i}`} className="rounded-md bg-slate-800/60 p-1">
            <div className={`w-full rounded ${color}`} style={{ height: `${Math.max(8, (v / max) * 72)}px` }} />
            <p className="mt-1 text-center text-[10px] font-medium text-muted-foreground">{labels[i] ?? ''}</p>
            <p className="text-center text-[10px] text-muted-foreground/80">{v}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
