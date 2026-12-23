import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { GlassCard, Reveal, SectionHeader } from '../shared';

const STEPS = [
  {
    emoji: '📤',
    title: 'Upload Campaign',
    description: 'Manufacturers upload approved campaigns, logos, banners, and creatives.',
  },
  {
    emoji: '🎨',
    title: 'Auto Brand',
    description: 'Retailer logos, store names, and details are applied to every template.',
  },
  {
    emoji: '🚀',
    title: 'Distribute',
    description: 'Retailers instantly access and download ready-to-use marketing assets.',
  },
] as const;

export function LandingHowItWorks() {
  return (
    <section id="how-it-works" className="relative z-10 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeader
            eyebrow="How Brand Mirror works"
            title="From one upload to every storefront"
            description="Three simple steps replace manual sharing with instant, on-brand distribution."
          />
        </Reveal>

        <div className="mt-16 grid gap-6 lg:hidden">
          {STEPS.map((step, i) => (
            <Reveal key={step.title} delay={i * 0.1}>
              <GlassCard className="h-full p-8 text-center">
                <span className="text-4xl" aria-hidden>
                  {step.emoji}
                </span>
                <h3 className="mt-4 text-xl font-semibold text-white">{step.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-400">{step.description}</p>
              </GlassCard>
            </Reveal>
          ))}
        </div>

        <div className="mt-16 hidden items-stretch lg:flex lg:gap-6">
          {STEPS.map((step, i) => (
            <div key={step.title} className="contents">
              <Reveal delay={i * 0.1} className="flex min-w-0 flex-1">
                <GlassCard className="h-full w-full p-8 text-left">
                  <span className="text-4xl" aria-hidden>
                    {step.emoji}
                  </span>
                  <h3 className="mt-4 text-xl font-semibold text-white">{step.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">{step.description}</p>
                </GlassCard>
              </Reveal>
              {i < STEPS.length - 1 && (
                <motion.div
                  className="flex shrink-0 items-center self-center px-1"
                  animate={{ x: [0, 6, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  aria-hidden
                >
                  <ArrowRight className="h-6 w-6 text-[#2F7DFF]" />
                </motion.div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
