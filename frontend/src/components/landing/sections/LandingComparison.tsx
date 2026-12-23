import { Check, X } from 'lucide-react';
import { GlassCard, Reveal, SectionHeader } from '../shared';

const TRADITIONAL = [
  'Manual sharing',
  'WhatsApp groups',
  'Version confusion',
  'Brand inconsistency',
] as const;

const BRAND_MIRROR = [
  'Centralized management',
  'Instant distribution',
  'Brand compliance',
  'Download tracking',
] as const;

export function LandingComparison() {
  return (
    <section className="relative z-10 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeader
            eyebrow="Why Brand Mirror"
            title="Leave fragmented workflows behind"
            description="See how centralized co-branding compares to the traditional approach."
          />
        </Reveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <Reveal delay={0.08}>
            <GlassCard className="h-full p-8" hover={false}>
              <h3 className="text-lg font-semibold text-slate-400">Traditional Process</h3>
              <ul className="mt-6 space-y-4">
                {TRADITIONAL.map((item) => (
                  <li key={item} className="flex items-center gap-3 text-slate-400">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-500/15">
                      <X className="h-3.5 w-3.5 text-red-400" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </GlassCard>
          </Reveal>

          <Reveal delay={0.16}>
            <GlassCard className="relative h-full overflow-hidden p-8 ring-1 ring-[#2F7DFF]/30">
              <div
                className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-[#7B4DFF]/20 blur-3xl"
                aria-hidden
              />
              <h3 className="relative text-lg font-semibold landing-gradient-text">Brand Mirror</h3>
              <ul className="relative mt-6 space-y-4">
                {BRAND_MIRROR.map((item) => (
                  <li key={item} className="flex items-center gap-3 text-white">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20">
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </GlassCard>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
