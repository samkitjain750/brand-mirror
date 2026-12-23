import { motion } from 'framer-motion';
import { Building2, Shield, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RetailerSecuritySection } from '@/components/security/RetailerSecuritySection';
import { profileGlassCard, profileSectionSubtitle, profileSectionTitle } from './profileStyles';

function ReadOnlyCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof User;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className={cn(profileGlassCard, 'p-4')}>
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-background/50 text-primary">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-1 truncate text-sm font-medium text-foreground">{value}</p>
          {hint && <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>}
        </div>
      </div>
    </div>
  );
}

export function RetailerProfileAccountPanel({
  username,
  status,
  manufacturerName,
}: {
  username: string;
  status?: string;
  manufacturerName?: string;
}) {
  const statusLabel = status ? status.charAt(0) + status.slice(1).toLowerCase() : '—';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.06 }}
      className="space-y-4"
    >
      <div>
        <h2 className={profileSectionTitle}>Account & security</h2>
        <p className={profileSectionSubtitle}>Sign-in and recovery settings</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <ReadOnlyCard
          icon={User}
          label="Username"
          value={username || '—'}
          hint="Set by your manufacturer · used to sign in"
        />
        <ReadOnlyCard
          icon={Shield}
          label="Account status"
          value={statusLabel}
          hint={status === 'ACTIVE' ? 'Full access to templates' : 'Contact your manufacturer'}
        />
      </div>

      {manufacturerName && (
        <ReadOnlyCard icon={Building2} label="Manufacturer" value={manufacturerName} />
      )}

      <div className={cn(profileGlassCard, 'p-4 md:p-5')}>
        <div className="mb-4 flex items-center gap-2">
          <Shield className="h-4 w-4 text-primary" />
          <p className="text-sm font-semibold">Email & verification</p>
        </div>
        <RetailerSecuritySection embedded />
      </div>
    </motion.div>
  );
}
