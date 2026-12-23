import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Layers, Save, Store } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { StoreLogo } from '@/components/retailers/StoreLogo';
import { profileGlassCard } from './profileStyles';

export function RetailerProfileHeader({
  storeName,
  storeLogo,
  username,
  status,
  manufacturerName,
  completeness,
  isDirty,
  isSaving,
  onSave,
}: {
  storeName: string;
  storeLogo: string | null;
  username: string;
  status?: string;
  manufacturerName?: string;
  completeness: number;
  isDirty: boolean;
  isSaving: boolean;
  onSave: () => void;
}) {
  const isActive = status === 'ACTIVE';

  return (
    <motion.header
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn(profileGlassCard, 'p-5 md:p-6')}
    >
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl"
        aria-hidden
      />
      <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-background/50 p-1.5 ring-2 ring-primary/20 md:h-[72px] md:w-[72px] md:p-2">
            {storeName ? (
              <StoreLogo
                storeName={storeName}
                logo={storeLogo}
                layout="intrinsic"
                objectFit="contain"
                className="max-h-full max-w-full"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-primary">
                <Store className="h-7 w-7" />
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-semibold tracking-tight md:text-2xl">
                {storeName || 'Your store'}
              </h1>
              <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                Retailer
              </span>
              {status && (
                <Badge variant={isActive ? 'success' : 'default'}>
                  {isActive ? 'Active' : status}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              @{username || '—'}
              {manufacturerName ? (
                <span className="text-muted-foreground/80"> · {manufacturerName}</span>
              ) : null}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          <Button variant="outline" size="sm" className="bg-background/40" asChild>
            <Link to="/retailer/templates">
              <Layers className="h-4 w-4" />
              Templates
            </Link>
          </Button>
          <Button
            size="sm"
            disabled={!isDirty || isSaving}
            onClick={onSave}
            className={cn(isDirty && 'shadow-md shadow-primary/20')}
          >
            <Save className="h-4 w-4" />
            {isSaving ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </div>

      <div className="relative mt-5 border-t border-white/[0.06] pt-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-muted-foreground">Profile completion</span>
          <span className="font-semibold tabular-nums text-primary">{completeness}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500"
            initial={{ width: 0 }}
            animate={{ width: `${completeness}%` }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        {completeness < 100 && (
          <Link
            to="#store-information"
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
          >
            Complete missing fields <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>
    </motion.header>
  );
}
