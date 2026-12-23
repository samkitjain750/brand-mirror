import '@/components/linktree/linktree.css';
import { motion } from 'framer-motion';
import {
  Calendar,
  Globe,
  LogIn,
  MessageCircle,
  Play,
  ScanLine,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { productName } from '@/design-system/brand';
import { CampaignCreativePreview } from '@/components/landing/CampaignCreativePreview';
import { HERO_CAMPAIGN } from '@/components/landing/landingVisuals';
import { cn } from '@/lib/utils';

const SITE_URL = 'https://brandmirror.socialsolicitor.tech';
const WHATSAPP = `https://wa.me/?text=${encodeURIComponent('Hi Brand Mirror Support')}`;
const DEMO_MAIL = 'mailto:support@brandmirror.in?subject=Schedule%20a%20Brand%20Mirror%20Demo';
const TUTORIAL_URL = `${SITE_URL}/#how-it-works`;

const ACTIONS = [
  {
    href: '/scan',
    label: 'Scan visiting card',
    icon: ScanLine,
    internal: true,
  },
  {
    href: '/login',
    label: 'Login Dashboard',
    icon: LogIn,
    internal: true,
  },
  {
    href: SITE_URL,
    label: 'Visit Website',
    icon: Globe,
    external: true,
  },
  {
    href: TUTORIAL_URL,
    label: 'Watch Tutorial',
    icon: Play,
    external: true,
  },
  {
    href: WHATSAPP,
    label: 'WhatsApp Support',
    icon: MessageCircle,
    external: true,
  },
] as const;

function LinktreeBackground() {
  return (
    <>
      <div className="linktree-bg" aria-hidden />
      <div className="linktree-bg-grid" aria-hidden />
    </>
  );
}

function DashboardPreview() {
  return (
    <motion.div
      className="linktree-float relative"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, duration: 0.5 }}
    >
      <span className="mb-3 flex justify-center">
        <span className="rounded-full border border-[#2F7DFF]/25 bg-[#2F7DFF]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#5BE7FF]">
          Trusted by Manufacturers &amp; Retailers
        </span>
      </span>

      <div className="linktree-glass overflow-hidden shadow-2xl shadow-[#2F7DFF]/10">
        <div className="flex items-center gap-2 border-b border-white/8 px-3 py-2.5">
          <span className="h-2 w-2 rounded-full bg-red-500/70" />
          <span className="h-2 w-2 rounded-full bg-amber-500/70" />
          <span className="h-2 w-2 rounded-full bg-emerald-500/70" />
          <span className="ml-1 truncate text-[10px] text-slate-500">brandmirror.app</span>
        </div>

        <div className="p-3">
          <div className="flex gap-3 rounded-xl border border-white/8 bg-white/[0.03] p-2.5">
            <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg">
              <CampaignCreativePreview variant="diwali" compact className="h-full min-h-14" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{HERO_CAMPAIGN.name}</p>
              <p className="mt-0.5 flex items-center gap-3 text-[10px] text-slate-400">
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {HERO_CAMPAIGN.retailers}
                </span>
                <span className="flex items-center gap-1 text-emerald-400/90">
                  <TrendingUp className="h-3 w-3" />
                  Live
                </span>
              </p>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {[
              { l: 'Retailers', v: '128' },
              { l: 'Templates', v: '42' },
              { l: 'Downloads', v: '3.2k' },
            ].map((s) => (
              <div
                key={s.l}
                className="rounded-lg border border-white/6 bg-white/[0.03] px-2 py-1.5 text-center"
              >
                <p className="text-[9px] text-slate-500">{s.l}</p>
                <p className="text-xs font-bold text-white">{s.v}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ActionCard({
  href,
  label,
  icon: Icon,
  internal,
  delay,
}: {
  href: string;
  label: string;
  icon: typeof LogIn;
  internal?: boolean;
  delay: number;
}) {
  const className = cn(
    'linktree-action-card group flex flex-col items-center justify-center gap-2.5 px-3 py-5 text-center',
  );
  const content = (
    <>
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#2F7DFF]/30 to-[#7B4DFF]/30 ring-1 ring-[#2F7DFF]/25 transition-all group-hover:ring-[#7B4DFF]/50">
        <Icon className="h-5 w-5 text-[#5BE7FF]" strokeWidth={2} />
      </span>
      <span className="text-sm font-semibold text-white">{label}</span>
    </>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
    >
      {internal ? (
        <Link to={href} className={className}>
          {content}
        </Link>
      ) : (
        <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
          {content}
        </a>
      )}
    </motion.div>
  );
}

export default function LinktreePage() {
  return (
    <motion.div
      className="linktree-page relative"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <LinktreeBackground />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-8 sm:py-10">
        <div className="flex flex-col gap-6 sm:gap-7">
          {/* Hero */}
          <motion.header
            className="text-center"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <div className="relative mx-auto mb-5 inline-flex">
              <span className="linktree-logo-glow" aria-hidden />
              <motion.img
                src="/brand/logo.webp"
                alt={productName}
                className="relative z-10 h-16 w-16 rounded-2xl object-contain ring-1 ring-white/10 sm:h-[4.5rem] sm:w-[4.5rem]"
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              />
            </div>

            <h1 className="text-xl font-bold leading-snug tracking-tight text-white sm:text-2xl">
              Publish Once.{' '}
              <span className="linktree-gradient-text">Distribute Everywhere.</span>
            </h1>
            <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-slate-400">
              Co-Branded Marketing Platform for Manufacturers &amp; Retailers
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <Link
                to="/login"
                className="linktree-btn-primary inline-flex h-11 items-center justify-center rounded-xl px-6 text-sm font-semibold text-white"
              >
                Login Dashboard
              </Link>
              <a
                href={SITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="linktree-btn-secondary inline-flex h-11 items-center justify-center rounded-xl px-6 text-sm font-semibold text-white"
              >
                Visit Website
              </a>
            </div>
          </motion.header>

          {/* Product preview */}
          <DashboardPreview />

          {/* Quick actions */}
          <motion.section
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25, duration: 0.45 }}
            aria-label="Quick actions"
          >
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {ACTIONS.map((action, i) => (
                <ActionCard
                  key={action.label}
                  href={action.href}
                  label={action.label}
                  icon={action.icon}
                  internal={'internal' in action && action.internal}
                  delay={0.3 + i * 0.05}
                />
              ))}
            </div>
          </motion.section>

          {/* Contact */}
          <motion.section
            className="linktree-glass px-5 py-4"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.4 }}
            aria-label="Contact"
          >
            <p className="text-center text-sm text-slate-400">
              <a
                href="mailto:support@brandmirror.in"
                className="font-medium text-white transition-colors hover:text-[#5BE7FF]"
              >
                support@brandmirror.in
              </a>
            </p>
            <div className="mt-3 flex gap-2">
              <a
                href={DEMO_MAIL}
                className="linktree-btn-secondary flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-white"
              >
                <Calendar className="h-3.5 w-3.5" />
                Schedule Demo
              </a>
              <a
                href={WHATSAPP}
                target="_blank"
                rel="noopener noreferrer"
                className="linktree-btn-primary flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            </div>
          </motion.section>

          <p className="text-center text-[10px] text-slate-600">
            © {new Date().getFullYear()} {productName}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
