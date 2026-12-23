import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Eye, KeyRound, MoreHorizontal, Plus, ShieldOff } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { adminApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { canPlatformWrite, type AdminManufacturerListItem, type ManufacturerPlan } from '@/types';
import { FadeIn } from '@/components/primitives/Motion';
import { Surface, Badge } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { SkeletonTableBody } from '@/components/primitives/SkeletonLayouts';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { getErrorMessage } from '@/services/api';

const PLANS: ManufacturerPlan[] = ['STARTER', 'PROFESSIONAL', 'ENTERPRISE'];

export default function AdminManufacturersPage() {
  const queryClient = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);
  const canWrite = role ? canPlatformWrite(role) : false;
  const [createOpen, setCreateOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<AdminManufacturerListItem | null>(null);
  const [newPassword, setNewPassword] = useState('123');
  const [form, setForm] = useState({
    companyName: '',
    contactName: '',
    contactEmail: '',
    phone: '',
    username: '',
    password: '123',
    plan: 'STARTER' as ManufacturerPlan,
    maxRetailers: '',
    maxTemplates: '',
  });

  const { data: manufacturers = [], isLoading } = useQuery({
    queryKey: ['admin', 'manufacturers'],
    queryFn: async () => (await adminApi.listManufacturers()).data.data,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminApi.createManufacturer({
        companyName: form.companyName.trim(),
        contactName: form.contactName.trim() || undefined,
        contactEmail: form.contactEmail.trim() || undefined,
        email: form.contactEmail.trim() || undefined,
        phone: form.phone.trim() || undefined,
        username: form.username.trim().toLowerCase(),
        password: form.password,
        plan: form.plan,
        maxRetailers: form.maxRetailers ? Number(form.maxRetailers) : null,
        maxTemplates: form.maxTemplates ? Number(form.maxTemplates) : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'manufacturers'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      setCreateOpen(false);
      toast({ title: 'Manufacturer created' });
    },
    onError: (err) =>
      toast({ title: 'Create failed', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACTIVE' | 'SUSPENDED' }) =>
      adminApi.updateManufacturer(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'manufacturers'] });
      toast({ title: 'Manufacturer updated' });
    },
    onError: (err) =>
      toast({ title: 'Update failed', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const resetMutation = useMutation({
    mutationFn: () => adminApi.resetManufacturerPassword(resetTarget!.id, newPassword),
    onSuccess: () => {
      setResetTarget(null);
      toast({ title: 'Password reset' });
    },
    onError: (err) =>
      toast({ title: 'Reset failed', description: getErrorMessage(err), variant: 'destructive' }),
  });

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">Manufacturers</h2>
            <p className="text-muted-foreground">Create and manage manufacturer accounts on the platform.</p>
          </div>
          {canWrite && (
            <Button className="gap-2" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create manufacturer
            </Button>
          )}
        </div>
      </FadeIn>

      <FadeIn delay={0.05}>
        <Surface padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/30 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Retailers</th>
                  <th className="px-4 py-3 font-medium">Templates</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <SkeletonTableBody rows={8} columns={7} />
                ) : (
                  manufacturers.map((m) => (
                    <tr key={m.id} className="border-b border-border/40 last:border-0">
                    <td className="px-4 py-3">
                      <div className="font-medium">{m.companyName}</div>
                      <div className="text-xs text-muted-foreground">{m.username}</div>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{m.retailerCount}</td>
                    <td className="px-4 py-3 tabular-nums">{m.templateCount}</td>
                    <td className="px-4 py-3">
                      <Badge variant="default">{m.plan}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={m.status === 'ACTIVE' ? 'success' : 'danger'}>
                        {m.status === 'ACTIVE' ? 'Active' : 'Suspended'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(m.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" asChild>
                          <Link to={`/admin/manufacturers/${m.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        {canWrite && (
                          <DropdownMenu.Root>
                            <DropdownMenu.Trigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenu.Trigger>
                            <DropdownMenu.Portal>
                              <DropdownMenu.Content
                                align="end"
                                className="z-50 min-w-[180px] rounded-xl border border-border bg-popover p-1 shadow-lg"
                              >
                                <DropdownMenu.Item
                                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none hover:bg-muted"
                                  onSelect={() => setResetTarget(m)}
                                >
                                  <KeyRound className="h-4 w-4" /> Reset password
                                </DropdownMenu.Item>
                                <DropdownMenu.Item
                                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none hover:bg-muted"
                                  onSelect={() =>
                                    updateMutation.mutate({
                                      id: m.id,
                                      status: m.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                                    })
                                  }
                                >
                                  <ShieldOff className="h-4 w-4" />
                                  {m.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                                </DropdownMenu.Item>
                              </DropdownMenu.Content>
                            </DropdownMenu.Portal>
                          </DropdownMenu.Root>
                        )}
                      </div>
                    </td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {!isLoading && manufacturers.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
              <Building2 className="h-10 w-10 text-muted-foreground" />
              <p className="text-muted-foreground">No manufacturers yet.</p>
            </div>
          )}
        </Surface>
      </FadeIn>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create manufacturer</DialogTitle>
            <DialogDescription>
              Creates auth account + manufacturer profile. Share login credentials with the client.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Company name" className="sm:col-span-2">
              <Input
                value={form.companyName}
                onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
              />
            </Field>
            <Field label="Contact person">
              <Input
                value={form.contactName}
                onChange={(e) => setForm((f) => ({ ...f, contactName: e.target.value }))}
              />
            </Field>
            <Field label="Contact email">
              <Input
                type="email"
                value={form.contactEmail}
                onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))}
              />
            </Field>
            <Field label="Phone">
              <Input
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </Field>
            <Field label="Username">
              <Input
                value={form.username}
                onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
              />
            </Field>
            <Field label="Password">
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              />
            </Field>
            <Field label="Plan" className="sm:col-span-2">
              <div className="flex flex-wrap gap-2">
                {PLANS.map((plan) => (
                  <button
                    key={plan}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, plan }))}
                    className={`rounded-lg border px-3 py-1.5 text-sm ${
                      form.plan === plan
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border text-muted-foreground'
                    }`}
                  >
                    {plan}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Max retailers">
              <Input
                type="number"
                value={form.maxRetailers}
                onChange={(e) => setForm((f) => ({ ...f, maxRetailers: e.target.value }))}
                placeholder="Unlimited"
              />
            </Field>
            <Field label="Max templates">
              <Input
                type="number"
                value={form.maxTemplates}
                onChange={(e) => setForm((f) => ({ ...f, maxTemplates: e.target.value }))}
                placeholder="Unlimited"
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={createMutation.isPending || !form.companyName.trim() || !form.username.trim()}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending ? 'Creating…' : 'Create account'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(resetTarget)} onOpenChange={(open) => !open && setResetTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset password</DialogTitle>
            <DialogDescription>
              Set a new password for {resetTarget?.companyName} ({resetTarget?.username}).
            </DialogDescription>
          </DialogHeader>
          <Input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setResetTarget(null)}>
              Cancel
            </Button>
            <Button disabled={resetMutation.isPending} onClick={() => resetMutation.mutate()}>
              Reset password
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={className}>
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
