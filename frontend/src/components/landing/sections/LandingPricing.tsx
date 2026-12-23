import { Check } from 'lucide-react';
import {
  GlassCard,
  LandingPrimaryButton,
  Reveal,
  SectionHeader,
} from '../shared';
import { useLandingDemo } from '../LandingDemoProvider';

const FEATURES = [
  'Unlimited Campaigns',
  'Auto-Branded Creatives',
  'Retailer Distribution',
  'Analytics Dashboard',
  'Priority Support',
] as const;

export function LandingPricing() {
  const { openRequestDemo } = useLandingDemo();

  return (
    <section id="pricing" className="relative z-10 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeader eyebrow="Simple Pricing" title="One plan. Everything included." />
        </Reveal>

        <Reveal delay={0.1}>
          <div className="mx-auto mt-14 max-w-lg">
            <GlassCard className="relative overflow-hidden p-8 sm:p-10" hover={false}>
              <div
                className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#2F7DFF]/20 blur-3xl"
                aria-hidden
              />
              <div
                className="pointer-events-none absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-[#7B4DFF]/15 blur-3xl"
                aria-hidden
              />

              <div className="relative text-center">
                <p className="text-sm font-medium text-slate-400">Simple Pricing</p>
                <p className="mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl">
                  ₹4,999
                  <span className="text-lg font-medium text-slate-400">/month</span>
                </p>
                <p className="mt-4 text-lg font-semibold text-white">
                  Publish Once.{' '}
                  <span className="landing-gradient-text">Distribute Everywhere.</span>
                </p>
              </div>

              <ul className="relative mt-8 space-y-3.5">
                {FEATURES.map((feature) => (
                  <li key={feature} className="flex items-center gap-3 text-sm text-slate-200 sm:text-base">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20">
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>

              <div className="relative mt-8 border-t border-white/10 pt-8 text-center">
                <p className="text-sm font-semibold text-[#5BE7FF]">10-Day Free Trial</p>
                <LandingPrimaryButton
                  onClick={openRequestDemo}
                  className="mt-4 w-full sm:mt-5"
                >
                  Start Free Trial
                </LandingPrimaryButton>
              </div>
            </GlassCard>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
