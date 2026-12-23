import { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  MapPin,
  Plus,
  RefreshCw,
  Share2,
  X,
  CheckCircle2,
} from 'lucide-react';
import { profileApi, retailersApi, templatesApi } from '@/services';
import { getErrorMessage } from '@/services/api';
import { useShellStore } from '@/store/shellStore';
import { FadeIn, HoverLift } from '@/components/primitives/Motion';
import { Surface } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { SkeletonCardGrid } from '@/components/primitives/SkeletonLayouts';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { GroupMultiSelect } from '@/components/retailers/GroupMultiSelect';
import { BrandEmptyState } from '@/components/brand/BrandEmptyState';
import { AddressFields } from '@/components/address/AddressFields';
import { RetailerNameField } from '@/components/retailers/RetailerNameField';
import { StoreNameField } from '@/components/retailers/StoreNameField';
import {
  addressFormToPayload,
  EMPTY_ADDRESS_FORM,
  formatFullAddress,
  type AddressFormValues,
} from '@/lib/address';
import { StoreLogo } from '@/components/retailers/StoreLogo';
import {
  addressValidationMessage,
  isAddressValid,
  isStoreNameValid,
  optionalRetailerNameValidationMessage,
  storeNameValidationMessage,
} from '@/lib/retailerFieldLimits';

type RetailerFormState = {
  storeName: string;
  retailerName: string;
  username: string;
  password: string;
  email: string;
  phone: string;
} & AddressFormValues;

const EMPTY_RETAILER_FORM: RetailerFormState = {
  storeName: '',
  retailerName: '',
  username: '',
  password: '',
  email: '',
  phone: '',
  ...EMPTY_ADDRESS_FORM,
};

function addressFromForm(form: RetailerFormState): AddressFormValues {
  return {
    addressLine1: form.addressLine1,
    city: form.city,
    state: form.state,
    pincode: form.pincode,
  };
}
import { ListPagination } from '@/features/analytics/ListPagination';
import { usePaginatedList } from '@/features/analytics/usePaginatedList';
import type { Retailer, RetailerGroup, TemplateListItem } from '@/types';
import { generateRetailerPassword } from '@/utils/generateRetailerPassword';
import {
  PHONE_DIGIT_LENGTH,
  phoneDigitsOnly,
  phoneValidationMessage,
  stripPhoneInput,
} from '@/lib/phone';
import { cn } from '@/lib/utils';

const RETAILERS_PAGE_SIZE = 24;

export default function RetailersPage() {
  const search = useShellStore((s) => s.globalSearchQuery);
  const [page, setPage] = useState(1);
  const [editRetailer, setEditRetailer] = useState<Retailer | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<RetailerFormState>(EMPTY_RETAILER_FORM);
  const [createdCreds, setCreatedCreds] = useState<{
    storeName: string;
    username: string;
    password: string;
    phone?: string;
  } | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupColor, setGroupColor] = useState('#8B5CF6');
  const [groupsDrawerOpen, setGroupsDrawerOpen] = useState(false);
  const [groupToDelete, setGroupToDelete] = useState<RetailerGroup | null>(null);
  const [assignGroupsOpen, setAssignGroupsOpen] = useState(false);
  const [assignGroupsRetailerIds, setAssignGroupsRetailerIds] = useState<string[]>([]);
  const [assignGroupsLabel, setAssignGroupsLabel] = useState('');
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [addGroupIds, setAddGroupIds] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [groupFilterIds, setGroupFilterIds] = useState<string[]>([]);
  const [usernameInput, setUsernameInput] = useState('');
  const [debouncedUsername, setDebouncedUsername] = useState('');
  const [debouncedPhone, setDebouncedPhone] = useState('');
  const [debouncedEmail, setDebouncedEmail] = useState('');
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, groupFilterIds]);

  const { data: retailerPage, isLoading } = useQuery({
    queryKey: ['retailers', 'list', page, search, statusFilter, groupFilterIds],
    queryFn: async () =>
      (
        await retailersApi.list({
          page,
          limit: RETAILERS_PAGE_SIZE,
          search: search.trim() || undefined,
          status: statusFilter,
          groupIds: groupFilterIds.length ? groupFilterIds.join(',') : undefined,
        })
      ).data.data,
  });
  const retailers = retailerPage?.items ?? [];
  const { data: dashboardStats } = useQuery({
    queryKey: ['dashboard', 'manufacturer'],
    queryFn: async () => (await profileApi.getDashboard()).data.data,
  });
  const { data: groups = [] } = useQuery({
    queryKey: ['retailer-groups'],
    queryFn: async () => (await retailersApi.getGroups()).data.data as RetailerGroup[],
  });
  const {
    paginatedItems: paginatedGroups,
    setPage: setGroupsPage,
    ...groupsPagination
  } = usePaginatedList(groups, 8, groupsDrawerOpen);
  const { data: templates = [] } = useQuery({
    queryKey: ['templates'],
    queryFn: async () => (await templatesApi.getAll()).data.data as TemplateListItem[],
    enabled: groupsDrawerOpen || groupToDelete !== null,
  });
  useEffect(() => {
    const nextValue = usernameInput.trim().toLowerCase();
    if (!nextValue) {
      setDebouncedUsername('');
      return;
    }
    const timeoutId = window.setTimeout(() => setDebouncedUsername(nextValue), 250);
    return () => window.clearTimeout(timeoutId);
  }, [usernameInput]);

  const phoneDigits = phoneDigitsOnly(form.phone);
  const emailTrimmed = form.email.trim().toLowerCase();
  const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed);

  useEffect(() => {
    if (!phoneDigits) {
      setDebouncedPhone('');
      return;
    }
    const timeoutId = window.setTimeout(() => setDebouncedPhone(phoneDigits), 250);
    return () => window.clearTimeout(timeoutId);
  }, [phoneDigits]);

  useEffect(() => {
    if (!emailLooksValid) {
      setDebouncedEmail('');
      return;
    }
    const timeoutId = window.setTimeout(() => setDebouncedEmail(emailTrimmed), 250);
    return () => window.clearTimeout(timeoutId);
  }, [emailTrimmed, emailLooksValid]);
  const usernamePatternOk = /^[a-z0-9._-]+$/.test(usernameInput.trim());
  const shouldCheckUsername =
    addOpen && usernameInput.trim().length >= 3 && usernamePatternOk;
  const { data: usernameAvailability, isFetching: isCheckingUsername } = useQuery({
    queryKey: ['retailer-username-availability', debouncedUsername],
    enabled: shouldCheckUsername && debouncedUsername.length >= 3,
    queryFn: async () =>
      (await retailersApi.checkUsernameAvailability(debouncedUsername)).data.data,
    retry: false,
    staleTime: 10_000,
  });

  const shouldCheckPhone =
    (addOpen || Boolean(editRetailer)) && debouncedPhone.length === PHONE_DIGIT_LENGTH;
  const phoneExcludeRetailerId = editRetailer?.id;
  const { data: phoneAvailability, isFetching: isCheckingPhone } = useQuery({
    queryKey: ['retailer-phone-availability', debouncedPhone, phoneExcludeRetailerId],
    enabled: shouldCheckPhone,
    queryFn: async () =>
      (
        await retailersApi.checkPhoneAvailability(
          debouncedPhone,
          phoneExcludeRetailerId,
        )
      ).data.data,
    retry: false,
    staleTime: 10_000,
  });

  const shouldCheckEmail = addOpen && debouncedEmail.length > 0;
  const { data: emailAvailability, isFetching: isCheckingEmail } = useQuery({
    queryKey: ['retailer-email-availability', debouncedEmail],
    enabled: shouldCheckEmail,
    queryFn: async () =>
      (await retailersApi.checkEmailAvailability(debouncedEmail)).data.data,
    retry: false,
    staleTime: 10_000,
  });

  const createMutation = useMutation<
    Awaited<ReturnType<typeof retailersApi.create>>,
    Error,
    Record<string, unknown>
  >({
    mutationFn: (payload) => retailersApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['retailers'] });
      toast({ title: 'Retailer created' });
    },
    onError: (err) => toast({ title: 'Failed to create retailer', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const editMutation = useMutation({
    mutationFn: (payload: Record<string, unknown> & { id: string }) =>
      retailersApi.update(payload.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['retailers'] });
      setEditRetailer(null);
      toast({ title: 'Retailer saved' });
    },
    onError: (err) => toast({ title: 'Failed to save retailer', description: getErrorMessage(err), variant: 'destructive' }),
  });
  const createGroupMutation = useMutation({
    mutationFn: (payload: { name: string; color?: string }) => retailersApi.createGroup(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['retailer-groups'] });
      setGroupName('');
      toast({ title: 'Group created' });
    },
    onError: (err) =>
      toast({ title: 'Failed to create group', description: getErrorMessage(err), variant: 'destructive' }),
  });
  const deleteGroupMutation = useMutation({
    mutationFn: (id: string) => retailersApi.deleteGroup(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['retailer-groups'] });
      queryClient.invalidateQueries({ queryKey: ['retailers'] });
      queryClient.invalidateQueries({ queryKey: ['templates'] });
      setGroupToDelete(null);
      toast({ title: 'Group deleted' });
    },
    onError: (err) =>
      toast({ title: 'Failed to delete group', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const templatesForGroup = useMemo(() => {
    if (!groupToDelete) return [];
    return templates.filter(
      (template) =>
        template.visibility === 'PUBLIC' &&
        template.publishScope === 'GROUPS' &&
        (template.targetGroups ?? []).some((target) => target.group.id === groupToDelete.id),
    );
  }, [groupToDelete, templates]);
  const assignGroupsMutation = useMutation({
    mutationFn: async ({ retailerIds, groupIds }: { retailerIds: string[]; groupIds: string[] }) => {
      await Promise.all(retailerIds.map((retailerId) => retailersApi.assignGroups(retailerId, groupIds)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['retailers'] });
      setAssignGroupsOpen(false);
      setAssignGroupsRetailerIds([]);
      toast({ title: 'Groups updated' });
    },
    onError: (err) =>
      toast({ title: 'Failed to assign groups', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const filtered = retailers;

  const stats = useMemo(() => {
    return {
      active: dashboardStats?.activeRetailers ?? 0,
      groups: groups.length,
      downloads: dashboardStats?.totalDownloads ?? 0,
      shares: dashboardStats?.totalShares ?? 0,
    };
  }, [dashboardStats?.activeRetailers, dashboardStats?.totalDownloads, dashboardStats?.totalShares, groups.length]);

  const phoneOk =
    !phoneDigits ||
    (phoneDigits.length === PHONE_DIGIT_LENGTH &&
      !isCheckingPhone &&
      phoneAvailability?.available === true);
  const emailOk =
    !emailTrimmed ||
    (emailLooksValid && !isCheckingEmail && emailAvailability?.available === true);

  const canSubmit = useMemo(
    () =>
      isStoreNameValid(form.storeName) &&
      isAddressValid(addressFromForm(form)) &&
      form.username.trim().length >= 3 &&
      form.password.length >= 6 &&
      usernamePatternOk &&
      usernameAvailability?.available === true &&
      phoneOk &&
      emailOk &&
      (!emailTrimmed || emailLooksValid),
    [
      emailLooksValid,
      emailOk,
      emailTrimmed,
      form.addressLine1,
      form.city,
      form.state,
      form.pincode,
      form.password,
      form.storeName,
      form.username,
      phoneOk,
      usernameAvailability?.available,
      usernamePatternOk,
    ],
  );
  const submitBlockReason =
    storeNameValidationMessage(form.storeName) ??
    optionalRetailerNameValidationMessage(form.retailerName) ??
    addressValidationMessage(addressFromForm(form)) ??
    (form.username.trim().length < 3
      ? 'Username must be at least 3 characters.'
      : !usernamePatternOk
        ? 'Only lowercase letters, numbers, ., _, - are allowed.'
        : isCheckingUsername
          ? 'Checking username availability...'
          : usernameAvailability?.available === false
            ? 'Username already taken.'
            : emailTrimmed && !emailLooksValid
              ? 'Enter a valid email address.'
              : isCheckingEmail
                ? 'Checking email availability...'
                : emailAvailability?.available === false
                  ? 'Email already in use.'
                  : phoneValidationMessage(phoneDigits)
                    ? phoneValidationMessage(phoneDigits)
                    : isCheckingPhone
                      ? 'Checking phone availability...'
                      : phoneAvailability?.available === false
                        ? 'Phone number already in use.'
                        : form.password.length < 6
                          ? 'Password must be at least 6 characters.'
                          : null);

  const openAssignGroups = (retailerIds: string[], label: string, groupIds: string[]) => {
    setAssignGroupsRetailerIds(retailerIds);
    setAssignGroupsLabel(label);
    setSelectedGroupIds(groupIds);
    setAssignGroupsOpen(true);
  };

  const shareCredentialsOnWhatsapp = (creds: {
    storeName: string;
    username: string;
    password: string;
    phone?: string;
  }) => {
    const loginUrl = `${window.location.origin}/login`;
    const text = `Brand Mirror Retailer Account\nStore: ${creds.storeName}\nUsername: ${creds.username}\nPassword: ${creds.password}\nLogin: ${loginUrl}`;
    const digits = (creds.phone || '').replace(/\D/g, '');
    const url = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const retailerCreated = Boolean(createdCreds);
  const createActionsDisabled =
    retailerCreated || createMutation.isPending || isCheckingUsername;

  const handleCreateRetailer = async (shareOnWhatsapp: boolean) => {
    if (retailerCreated || createMutation.isPending) return;
    try {
      const createdRetailer = await createMutation.mutateAsync({
        storeName: form.storeName.trim(),
        retailerName: form.retailerName.trim() || undefined,
        username: form.username.trim().toLowerCase(),
        password: form.password,
        email: form.email.trim() || undefined,
        phone: phoneDigits || undefined,
        ...addressFormToPayload(addressFromForm(form)),
      });
      if (addGroupIds.length) {
        await retailersApi.assignGroups(createdRetailer.data.data.id, addGroupIds);
        queryClient.invalidateQueries({ queryKey: ['retailers'] });
      }

      const creds = {
        storeName: form.storeName.trim(),
        username: form.username.trim().toLowerCase(),
        password: form.password,
        phone: phoneDigits || undefined,
      };

      if (shareOnWhatsapp) {
        shareCredentialsOnWhatsapp(creds);
        setForm(EMPTY_RETAILER_FORM);
        setUsernameInput('');
        setDebouncedUsername('');
        setAddGroupIds([]);
        setCreatedCreds(null);
        setAddOpen(false);
      } else {
        setCreatedCreds(creds);
      }
    } catch {
      // handled by mutation onError
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <FadeIn>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Retailers</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your retailer network and brand distribution.
            </p>
          </div>
          <div className="flex w-full shrink-0 flex-row items-center gap-2 sm:w-auto">
            <Button
              variant="outline"
              className="min-w-0 flex-1 px-2.5 text-xs sm:flex-none sm:px-4 sm:text-sm"
              onClick={() => setGroupsDrawerOpen(true)}
            >
              <FolderKanban className="h-4 w-4 shrink-0" />
              <span className="truncate">Manage Groups</span>
            </Button>
            <Button
              className="min-w-0 flex-1 px-2.5 text-xs sm:flex-none sm:px-4 sm:text-sm"
              onClick={() => {
                setForm(EMPTY_RETAILER_FORM);
                setUsernameInput('');
                setDebouncedUsername('');
                setAddGroupIds([]);
                setCreatedCreds(null);
                setAddOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Add retailer
            </Button>
          </div>
        </div>
      </FadeIn>

      <FadeIn delay={0.04}>
        <Surface
          padding="sm"
          className="grid grid-cols-2 gap-2 border-border/60 bg-gradient-to-b from-surface-elevated to-surface-elevated/80 lg:grid-cols-4"
        >
          <MiniStat label="Active Retailers" value={stats.active} />
          <MiniStat label="Groups" value={stats.groups} />
          <MiniStat label="Downloads" value={stats.downloads.toLocaleString()} />
          <MiniStat label="Shares" value={stats.shares.toLocaleString()} />
        </Surface>
      </FadeIn>

      <div className="sticky top-0 z-[30] -mx-3 bg-background/85 px-3 py-2.5 backdrop-blur sm:-mx-4 sm:px-4 md:-mx-8 md:px-8">
        <div className="flex flex-row items-center gap-2 sm:flex-wrap sm:justify-end">
          <select
            className="h-9 min-w-0 flex-1 rounded-lg border border-border/70 bg-background/40 pl-2.5 pr-8 text-xs text-foreground sm:min-w-[10rem] sm:flex-none sm:pl-3 sm:pr-10 sm:text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
          >
            <option value="ALL">All Retailers</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
          <div className="min-w-0 flex-1 sm:min-w-[16rem] sm:flex-none">
            <GroupMultiSelect
              groups={groups}
              value={groupFilterIds}
              onChange={setGroupFilterIds}
              emptyMessage="No groups yet."
              placeholder="Search groups…"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <SkeletonCardGrid count={8} />
      ) : filtered.length === 0 ? (
        <BrandEmptyState
          title={search || statusFilter !== 'ALL' || groupFilterIds.length ? 'No retailers match your filters' : 'No retailers yet'}
          description={
            search || statusFilter !== 'ALL' || groupFilterIds.length
              ? 'Try adjusting search or filters.'
              : 'Create your first retailer to start distributing templates and tracking downloads.'
          }
          action={
            search || statusFilter !== 'ALL' || groupFilterIds.length ? undefined : (
            <Button
              onClick={() => {
                setForm(EMPTY_RETAILER_FORM);
                setUsernameInput('');
                setDebouncedUsername('');
                setAddGroupIds([]);
                setCreatedCreds(null);
                setAddOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Create retailer
            </Button>
            )
          }
        />
      ) : (
        <div className="grid auto-rows-fr gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((r, i) => (
            <RetailerCard
              key={r.id}
              retailer={r}
              index={i}
              onView={() => navigate(`/manufacturer/retailers/${r.id}`)}
              onGroups={() =>
                openAssignGroups(
                  [r.id],
                  r.storeName,
                  (r.groupMemberships ?? []).map((m) => m.group.id),
                )
              }
            />
          ))}
        </div>
      )}

      {retailerPage && retailerPage.total > RETAILERS_PAGE_SIZE ? (
        <ListPagination
          page={page}
          totalPages={Math.max(1, Math.ceil(retailerPage.total / RETAILERS_PAGE_SIZE))}
          rangeStart={retailerPage.total === 0 ? 0 : (page - 1) * RETAILERS_PAGE_SIZE + 1}
          rangeEnd={Math.min(page * RETAILERS_PAGE_SIZE, retailerPage.total)}
          total={retailerPage.total}
          noun="retailers"
          onPageChange={setPage}
        />
      ) : null}

      <Dialog
        open={addOpen}
        onOpenChange={(open) => {
          setAddOpen(open);
          if (!open) {
            setCreatedCreds(null);
            setAddGroupIds([]);
          }
        }}
      >
        <DialogContent className="flex max-h-[min(90vh,40rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
          <DialogHeader className="shrink-0 space-y-1.5 border-b border-border/60 px-6 py-5 pr-12">
            <DialogTitle>Add retailer</DialogTitle>
            <DialogDescription>Create a new retailer for your network.</DialogDescription>
          </DialogHeader>
          <div
            className={cn(
              'min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-6 py-4 scrollbar-thin',
              retailerCreated && 'pointer-events-none opacity-60',
            )}
          >
            <StoreNameField
              value={form.storeName}
              onChange={(storeName) => setForm((prev) => ({ ...prev, storeName }))}
              hint="Shop or outlet name shown on creatives"
            />
            <RetailerNameField
              value={form.retailerName}
              onChange={(retailerName) => setForm((prev) => ({ ...prev, retailerName }))}
              hint="Business or proprietor name (optional)"
            />
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="Username (ID)"
              value={form.username}
              onChange={(e) => {
                const value = e.target.value.toLowerCase();
                setForm((prev) => ({ ...prev, username: value }));
                setUsernameInput(value);
              }}
            />
            {form.username.trim().length > 0 && (
              <p
                className={`text-xs ${
                  form.username.trim().length < 3 || !usernamePatternOk || usernameAvailability?.available === false
                    ? 'text-destructive'
                    : 'text-emerald-600'
                }`}
              >
                {form.username.trim().length < 3
                  ? 'Username must be at least 3 characters.'
                  : !usernamePatternOk
                    ? 'Only lowercase letters, numbers, ., _, - are allowed.'
                    : isCheckingUsername
                      ? 'Checking username availability...'
                      : usernameAvailability?.available === false
                        ? 'Username already taken.'
                        : 'Username available.'}
              </p>
            )}
            <div className="space-y-1">
              <div className="flex gap-2">
                <input
                  className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="Password"
                  type="text"
                  value={form.password}
                  onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="shrink-0"
                  onClick={() => setForm((prev) => ({ ...prev, password: generateRetailerPassword() }))}
                >
                  <RefreshCw className="h-4 w-4" />
                  Generate
                </Button>
              </div>
              {form.password.length > 0 && form.password.length < 6 && (
                <p className="text-xs text-destructive">Password must be at least 6 characters.</p>
              )}
            </div>
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="Email (optional)"
              type="email"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            />
            {form.email.trim().length > 0 && (
              <p
                className={`text-xs ${
                  !emailLooksValid || emailAvailability?.available === false
                    ? 'text-destructive'
                    : 'text-emerald-600'
                }`}
              >
                {!emailLooksValid
                  ? 'Enter a valid email address.'
                  : isCheckingEmail
                    ? 'Checking email availability...'
                    : emailAvailability?.available === false
                      ? 'Email already in use.'
                      : 'Email available.'}
              </p>
            )}
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="Phone (10 digits)"
              inputMode="numeric"
              maxLength={PHONE_DIGIT_LENGTH}
              value={form.phone}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, phone: stripPhoneInput(e.target.value) }))
              }
            />
            {form.phone.length > 0 && (
              <p
                className={`text-xs ${
                  phoneValidationMessage(phoneDigits) || phoneAvailability?.available === false
                    ? 'text-destructive'
                    : phoneDigits.length === PHONE_DIGIT_LENGTH
                      ? 'text-emerald-600'
                      : 'text-muted-foreground'
                }`}
              >
                {phoneValidationMessage(phoneDigits) ??
                  (isCheckingPhone
                    ? 'Checking phone availability...'
                    : phoneDigits.length === PHONE_DIGIT_LENGTH && phoneAvailability?.available === false
                      ? 'Phone number already in use.'
                      : phoneDigits.length === PHONE_DIGIT_LENGTH
                        ? 'Phone number available.'
                        : `${phoneDigits.length}/${PHONE_DIGIT_LENGTH} digits`)}
              </p>
            )}
            <AddressFields
              values={addressFromForm(form)}
              onChange={(address) => setForm((prev) => ({ ...prev, ...address }))}
              showIconOnFirst={false}
            />
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Assign groups (optional)</p>
              <GroupMultiSelect
                groups={groups}
                value={addGroupIds}
                onChange={setAddGroupIds}
                emptyMessage="No groups yet. Create one in Manage Groups first."
              />
            </div>
          </div>
          <div className="shrink-0 space-y-3 border-t border-border/60 bg-background px-6 py-4">
            {!retailerCreated && !canSubmit && submitBlockReason && (
              <p className="text-xs text-muted-foreground">{submitBlockReason}</p>
            )}
            {retailerCreated && createdCreds && (
              <>
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-sm font-medium text-emerald-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Retailer created
                </div>
                <div className="rounded-lg border border-border/70 bg-muted/30 p-3 text-xs">
                  <p className="font-medium text-foreground">Credentials ready</p>
                  <p className="text-muted-foreground">ID: {createdCreds.username}</p>
                  <p className="text-muted-foreground">Password: {createdCreds.password}</p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="mt-2"
                    onClick={() => shareCredentialsOnWhatsapp(createdCreds)}
                  >
                    <Share2 className="h-3.5 w-3.5" /> Share on WhatsApp
                  </Button>
                </div>
              </>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="ghost" onClick={() => setAddOpen(false)}>
                {retailerCreated ? 'Close' : 'Cancel'}
              </Button>
              <Button
                variant="outline"
                disabled={!canSubmit || createActionsDisabled}
                onClick={() => void handleCreateRetailer(true)}
              >
                <Share2 className="h-4 w-4" />
                {createMutation.isPending ? 'Creating...' : 'Create + WhatsApp'}
              </Button>
              <Button
                disabled={!canSubmit || createActionsDisabled}
                onClick={() => void handleCreateRetailer(false)}
              >
                {createMutation.isPending ? 'Creating...' : 'Create retailer'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editRetailer)} onOpenChange={(open) => { if (!open) setEditRetailer(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit retailer</DialogTitle>
            <DialogDescription>Update retailer details.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <StoreNameField
              value={form.storeName}
              onChange={(storeName) => setForm((prev) => ({ ...prev, storeName }))}
            />
            <RetailerNameField
              value={form.retailerName}
              onChange={(retailerName) => setForm((prev) => ({ ...prev, retailerName }))}
            />
            <AddressFields
              values={addressFromForm(form)}
              onChange={(address) => setForm((prev) => ({ ...prev, ...address }))}
              showIconOnFirst={false}
            />
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="Phone (10 digits)"
              inputMode="numeric"
              maxLength={PHONE_DIGIT_LENGTH}
              value={form.phone}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, phone: stripPhoneInput(e.target.value) }))
              }
            />
            {form.phone.length > 0 && (
              <p
                className={`text-xs ${
                  phoneValidationMessage(phoneDigits) || phoneAvailability?.available === false
                    ? 'text-destructive'
                    : phoneDigits.length === PHONE_DIGIT_LENGTH
                      ? 'text-emerald-600'
                      : 'text-muted-foreground'
                }`}
              >
                {phoneValidationMessage(phoneDigits) ??
                  (isCheckingPhone
                    ? 'Checking phone availability...'
                    : phoneDigits.length === PHONE_DIGIT_LENGTH && phoneAvailability?.available === false
                      ? 'Phone number already in use.'
                      : phoneDigits.length === PHONE_DIGIT_LENGTH
                        ? 'Phone number available.'
                        : `${phoneDigits.length}/${PHONE_DIGIT_LENGTH} digits`)}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setEditRetailer(null)}>Cancel</Button>
              <Button
                disabled={
                  !editRetailer ||
                  !isStoreNameValid(form.storeName) ||
                  !isAddressValid(addressFromForm(form)) ||
                  !phoneOk ||
                  editMutation.isPending ||
                  isCheckingPhone
                }
                onClick={() =>
                  editRetailer &&
                  editMutation.mutate({
                    id: editRetailer.id,
                    storeName: form.storeName.trim(),
                    retailerName: form.retailerName.trim(),
                    ...addressFormToPayload(addressFromForm(form)),
                    phone: phoneDigits || undefined,
                  })
                }
              >
                {editMutation.isPending ? 'Saving...' : 'Save changes'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={assignGroupsOpen}
        onOpenChange={(open) => {
          setAssignGroupsOpen(open);
          if (!open) setAssignGroupsRetailerIds([]);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {assignGroupsRetailerIds.length > 1 ? 'Bulk assign groups' : 'Assign groups'}
            </DialogTitle>
            <DialogDescription>
              {assignGroupsRetailerIds.length > 1
                ? `Assign selected groups to ${assignGroupsRetailerIds.length} retailers.`
                : `Choose groups for ${assignGroupsLabel || 'this retailer'}.`}
            </DialogDescription>
          </DialogHeader>
          <GroupMultiSelect
            groups={groups}
            value={selectedGroupIds}
            onChange={setSelectedGroupIds}
            emptyMessage="Create groups first to assign them."
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setAssignGroupsOpen(false)}>Cancel</Button>
            <Button
              disabled={!assignGroupsRetailerIds.length || assignGroupsMutation.isPending}
              onClick={() =>
                assignGroupsMutation.mutate({
                  retailerIds: assignGroupsRetailerIds,
                  groupIds: selectedGroupIds,
                })
              }
            >
              {assignGroupsMutation.isPending ? 'Saving...' : 'Save groups'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={groupsDrawerOpen} onOpenChange={setGroupsDrawerOpen}>
        <DialogContent className="fixed left-auto right-0 top-0 flex h-screen w-[440px] max-w-[95vw] translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-l border-border/50 bg-[#0d1420] p-0 shadow-[0_24px_80px_rgba(0,0,0,0.55)] [&>button]:hidden">
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="shrink-0 border-b border-border/50 bg-gradient-to-b from-white/[0.03] to-transparent px-6 py-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <DialogTitle className="text-xl">Manage Groups</DialogTitle>
                  <DialogDescription className="mt-1 text-xs">
                    Organize retailers and target template publishing.
                  </DialogDescription>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setGroupsDrawerOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="shrink-0 px-6 py-5">
              <div className="rounded-2xl border border-border/60 bg-surface-elevated/80 p-3">
                <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground/80">
                  Create Group
                </p>
                <div className="flex items-center gap-2">
                  <input
                    className="h-10 flex-1 rounded-lg border border-border/70 bg-background/50 px-3 text-sm"
                    placeholder="New group name"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                  />
                  <input
                    type="color"
                    className="h-10 w-12 rounded-lg border border-border/70 bg-transparent p-1"
                    value={groupColor}
                    onChange={(e) => setGroupColor(e.target.value)}
                  />
                  <Button
                    disabled={!groupName.trim() || createGroupMutation.isPending}
                    onClick={() => createGroupMutation.mutate({ name: groupName.trim(), color: groupColor })}
                  >
                    Create
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col px-6 pb-5">
              <p className="mb-2 shrink-0 text-[11px] font-medium uppercase tracking-wide text-muted-foreground/80">
                Existing Groups
              </p>
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
                {paginatedGroups.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center justify-between rounded-xl border border-border/60 bg-surface-elevated/70 px-3 py-2.5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: g.color || '#8B5CF6' }} />
                      <span className="truncate text-sm font-medium">{g.name}</span>
                      <span className="ml-auto shrink-0 rounded-full border border-border/60 px-2 py-0.5 text-[10px] text-muted-foreground">
                        {g.members?.length ?? 0}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-2 h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                      onClick={(e) => {
                        e.stopPropagation();
                        setGroupToDelete(g);
                      }}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
                {!groups.length && (
                  <div className="rounded-xl border border-dashed border-border/60 bg-background/30 px-3 py-8 text-center">
                    <p className="text-sm text-muted-foreground">No groups yet. Create your first group above.</p>
                  </div>
                )}
              </div>
              {groups.length > 0 && (
                <ListPagination
                  {...groupsPagination}
                  noun="groups"
                  onPageChange={setGroupsPage}
                  className="mt-3 shrink-0 pt-3"
                />
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={groupToDelete !== null} onOpenChange={(open) => !open && setGroupToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete group?</DialogTitle>
            <DialogDescription>
              {groupToDelete
                ? `Are you sure you want to delete "${groupToDelete.name}"? Retailers in this group will be unassigned. This action cannot be undone.`
                : ''}
            </DialogDescription>
          </DialogHeader>

          {groupToDelete && templatesForGroup.length > 0 ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
              <p className="font-medium text-amber-100">
                {templatesForGroup.length} template{templatesForGroup.length === 1 ? '' : 's'} published for this
                group only
              </p>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                {templatesForGroup.map((template) => (
                  <li key={template.id} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                    <span>{template.name}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">
                Deleting this group removes it from those publish targets. Affected retailers may lose access until
                you republish those templates.
              </p>
            </div>
          ) : groupToDelete ? (
            <p className="rounded-xl border border-border/60 bg-background/30 px-4 py-3 text-sm text-muted-foreground">
              No templates are currently published exclusively to this group.
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setGroupToDelete(null)} disabled={deleteGroupMutation.isPending}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={deleteGroupMutation.isPending || !groupToDelete}
              onClick={() => groupToDelete && deleteGroupMutation.mutate(groupToDelete.id)}
            >
              {deleteGroupMutation.isPending ? 'Deleting…' : 'Delete group'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}

function RetailerCard({
  retailer: r,
  index,
  onView,
  onGroups,
}: {
  retailer: Retailer;
  index: number;
  onView: () => void;
  onGroups: () => void;
}) {
  const groups = (r.groupMemberships ?? []).map((m) => m.group);
  const isActive = r.status === 'ACTIVE';
  const location = formatFullAddress(r);

  return (
    <FadeIn delay={0.03 + index * 0.02} className="h-full">
      <HoverLift className="h-full">
        <article
          role="button"
          tabIndex={0}
          onClick={onView}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onView();
            }
          }}
          className="group relative flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/50 bg-surface-elevated/95 shadow-sm transition-all duration-200 hover:border-primary/35 hover:shadow-[0_12px_32px_rgba(0,0,0,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          <div className="h-px shrink-0 bg-gradient-to-r from-primary/50 via-primary/15 to-transparent" />

          <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-3 sm:gap-3.5 sm:p-4">
            <div className="flex items-start gap-2.5 sm:gap-3">
              <div className="relative shrink-0">
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl ring-1 ring-border/60 sm:h-11 sm:w-11">
                  <StoreLogo storeName={r.storeName} logo={r.logo} className="rounded-xl" />
                </div>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-surface-elevated ${
                    isActive ? 'bg-emerald-400' : 'bg-muted-foreground/70'
                  }`}
                  aria-hidden
                />
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <h3 className="truncate text-sm font-semibold leading-tight text-foreground sm:text-[15px]" title={r.storeName}>
                  {r.storeName}
                </h3>
                <div className="mt-0.5 sm:mt-1">
                  {location ? (
                    <p
                      className="line-clamp-2 text-[11px] leading-snug text-muted-foreground sm:text-xs"
                      title={location}
                    >
                      <MapPin className="mr-1 inline h-3 w-3 shrink-0 align-text-bottom opacity-70" />
                      {location}
                    </p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground/70 sm:text-xs">No address on file</p>
                  )}
                </div>
              </div>
            </div>

            {groups.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {groups.map((group) => (
                  <span
                    key={group.id}
                    className="inline-flex max-w-full items-center gap-1 truncate rounded-md border px-2 py-0.5 text-[10px] font-medium sm:text-[11px]"
                    style={{
                      borderColor: group.color ? `${group.color}55` : undefined,
                      backgroundColor: group.color ? `${group.color}18` : undefined,
                      color: group.color || undefined,
                    }}
                    title={group.name}
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: group.color || 'currentColor' }}
                    />
                    <span className="truncate">{group.name}</span>
                  </span>
                ))}
              </div>
            )}

            <div className="mt-auto flex flex-col gap-2 sm:gap-3.5">
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-full shrink-0 border-border/60 bg-background/30 text-foreground hover:bg-background/60 sm:h-9"
              onClick={(e) => {
                e.stopPropagation();
                onGroups();
              }}
            >
              <FolderKanban className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {groups.length > 0 ? `Groups (${groups.length})` : 'Assign groups'}
            </Button>

            <div className="flex shrink-0 items-center justify-between border-t border-border/40 pt-2 sm:pt-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  isActive
                    ? 'bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20'
                    : 'bg-muted/40 text-muted-foreground ring-1 ring-border/50'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-muted-foreground'}`} />
                {isActive ? 'Active' : r.status === 'HOLD' ? 'On hold' : 'Inactive'}
              </span>
              {r.user?.username && (
                <span className="truncate text-[11px] text-muted-foreground">@{r.user.username}</span>
              )}
            </div>
            </div>
          </div>
        </article>
      </HoverLift>
    </FadeIn>
  );
}

function MiniStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-border/50 bg-background/25 px-2.5 py-2 sm:px-3 sm:py-2.5">
      <p className="text-[10px] uppercase leading-snug tracking-[0.06em] text-muted-foreground/80 sm:text-[11px] sm:tracking-[0.08em]">
        {label}
      </p>
      <p className="mt-0.5 text-lg font-semibold leading-none text-foreground sm:mt-1 sm:text-2xl">{value}</p>
    </div>
  );
}
