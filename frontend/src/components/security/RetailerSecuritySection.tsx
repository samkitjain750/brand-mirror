import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Mail, Shield } from 'lucide-react';
import { profileApi, securityApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { getErrorMessage } from '@/services/api';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Surface } from '@/components/primitives/Surface';
import { toast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';
import { SkeletonFormBlock } from '@/components/primitives/SkeletonLayouts';
import type { EmailVerificationStatus } from '@/types';
import { formatUserEmail } from '@/utils/userEmail';

const STATUS_LABELS: Record<EmailVerificationStatus, string> = {
  NOT_ADDED: 'Not Added',
  PENDING: 'Pending Verification',
  VERIFIED: 'Verified',
};

type PanelMode = 'add' | 'verify' | 'success';

function StatusBadge({ status }: { status: EmailVerificationStatus }) {
  const styles = {
    NOT_ADDED:
      'border-zinc-300 bg-zinc-600 text-white dark:border-zinc-600 dark:bg-zinc-500',
    PENDING:
      'border-amber-400/60 bg-amber-500 text-amber-950 dark:border-amber-500/50 dark:bg-amber-400 dark:text-amber-950',
    VERIFIED:
      'border-emerald-500/50 bg-emerald-600 text-white dark:border-emerald-500/40 dark:bg-emerald-500',
  } as const;

  return (
    <span
      className={cn(
        'inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow-sm',
        styles[status],
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

function defaultPanelMode(status: EmailVerificationStatus): PanelMode {
  if (status === 'PENDING') return 'verify';
  return 'add';
}

type RetailerSecuritySectionProps = {
  embedded?: boolean;
};

export function RetailerSecuritySection({ embedded = false }: RetailerSecuritySectionProps) {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  const [emailInput, setEmailInput] = useState('');
  const [code, setCode] = useState('');
  const [panelMode, setPanelMode] = useState<PanelMode>('add');

  const { data: security, isLoading } = useQuery({
    queryKey: ['security', 'email'],
    queryFn: async () => (await securityApi.getEmailStatus()).data.data,
  });

  const status = security?.status ?? 'NOT_ADDED';

  useEffect(() => {
    if (!security) return;
    setPanelMode(defaultPanelMode(security.status));
    if (security.status === 'NOT_ADDED') {
      setEmailInput('');
    }
  }, [security?.status]);

  const refreshUser = async () => {
    const updated = (await profileApi.get()).data.data;
    setUser(updated);
    await queryClient.invalidateQueries({ queryKey: ['security', 'email'] });
    await queryClient.invalidateQueries({ queryKey: ['profile'] });
  };

  const requestMutation = useMutation({
    mutationFn: async (email: string) => {
      const res = await securityApi.requestEmailVerification(email);
      return res.data.data as {
        message: string;
        devCode?: string;
      };
    },
    onSuccess: async (data) => {
      await refreshUser();
      setPanelMode('verify');
      setCode('');
      const hint = data.devCode
        ? `Development code: ${data.devCode} (also logged on the API server).`
        : 'Check your inbox (expires in 10 minutes).';
      toast({ title: 'Verification code sent', description: hint });
    },
    onError: (err) =>
      toast({ title: 'Could not send code', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const resendMutation = useMutation({
    mutationFn: async () => {
      const res = await securityApi.resendEmailVerification();
      return res.data.data as { devCode?: string };
    },
    onSuccess: (data) => {
      const hint = data.devCode ? `Development code: ${data.devCode}` : undefined;
      toast({ title: 'Code resent', description: hint });
    },
    onError: (err) =>
      toast({ title: 'Could not resend', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const verifyMutation = useMutation({
    mutationFn: () => securityApi.verifyEmailCode(code.trim()),
    onSuccess: async () => {
      await refreshUser();
      setPanelMode('success');
      toast({ title: 'Email verified successfully' });
    },
    onError: (err) =>
      toast({ title: 'Verification failed', description: getErrorMessage(err), variant: 'destructive' }),
  });

  const displayEmail = security?.email ? formatUserEmail(security.email) : null;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.trim());

  const body = isLoading ? (
    <SkeletonFormBlock fields={3} />
  ) : (
    <div className="space-y-4">
      <div className={cn('grid gap-4', 'sm:grid-cols-2')}>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Email address
          </p>
          <p className="mt-1 flex items-center gap-2 text-sm font-medium text-foreground">
            <Mail className="h-4 w-4 shrink-0 text-slate-500" />
            {displayEmail ?? '—'}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Verification status
          </p>
          <div className="mt-1">
            <StatusBadge status={status} />
          </div>
        </div>
      </div>

      {panelMode === 'success' && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          Email verified successfully
        </div>
      )}

      {status === 'VERIFIED' && panelMode !== 'success' && (
        <Button variant="outline" size="sm" onClick={() => setPanelMode('add')}>
          Change email
        </Button>
      )}

      {panelMode === 'add' && status !== 'VERIFIED' && (
        <div className="space-y-3 rounded-lg border border-white/[0.06] bg-muted/20 p-4">
          <p className="text-sm text-muted-foreground">
            {status === 'PENDING'
              ? 'Enter a new address to replace the pending email and receive a fresh code.'
              : 'Add your email for account recovery and security.'}
          </p>
          <label className="text-sm font-medium">Email address</label>
          <Input
            type="email"
            placeholder="you@store.com"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            autoComplete="email"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={!emailValid || requestMutation.isPending}
              onClick={() => requestMutation.mutate(emailInput.trim())}
            >
              {requestMutation.isPending ? 'Sending…' : 'Send verification code'}
            </Button>
            {status === 'PENDING' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEmailInput('');
                  setPanelMode('verify');
                }}
              >
                Back to verification
              </Button>
            )}
          </div>
        </div>
      )}

      {panelMode === 'verify' && status === 'PENDING' && (
        <div className="space-y-3 rounded-lg border border-white/[0.06] bg-muted/20 p-4">
          <p className="text-sm text-muted-foreground">
            Enter the 6-digit code sent to{' '}
            <span className="font-medium text-foreground">{displayEmail ?? emailInput}</span>
          </p>
          <Input
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="text-center font-mono text-lg tracking-[0.35em]"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={code.length !== 6 || verifyMutation.isPending}
              onClick={() => verifyMutation.mutate()}
            >
              {verifyMutation.isPending ? 'Verifying…' : 'Verify'}
            </Button>
            <Button
              variant="outline"
              disabled={resendMutation.isPending}
              onClick={() => resendMutation.mutate()}
            >
              Resend code
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEmailInput('');
                setPanelMode('add');
              }}
            >
              Change email
            </Button>
          </div>
        </div>
      )}

    </div>
  );

  if (embedded) {
    return <div className="border-t border-border/50 pt-4">{body}</div>;
  }

  return (
    <Surface padding="lg" className="border-white/[0.06]">
      <div className="mb-6 flex items-center gap-2">
        <Shield className="h-5 w-5 text-[#5BE7FF]" />
        <h3 className="text-lg font-semibold">Security</h3>
      </div>
      {body}
    </Surface>
  );
}
