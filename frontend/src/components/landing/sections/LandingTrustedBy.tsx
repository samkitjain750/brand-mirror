import { AnimatedCounter, GlassCard, Reveal, SectionHeader } from '../shared';
import { LogoMarquee } from '../LogoMarquee';

const STATS = [
  { value: 500, suffix: '+', label: 'Companies' },
  { value: 10000, suffix: '+', label: 'Assets Distributed' },
  { value: 95, suffix: '%', label: 'Faster Campaign Rollout' },
] as const;

export function LandingTrustedBy() {
  return (
    <section id="trusted" className="relative z-10 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeader
            eyebrow="Trusted by growing brands"
            title="Powering retail marketing at scale"
            description="Manufacturers and retailers rely on Brand Mirror for compliant, co-branded distribution."
          />
        </Reveal>
      </div>

      <LogoMarquee />

      <div className="mx-auto mt-10 max-w-6xl px-4 sm:mt-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {STATS.map((stat, i) => (
            <Reveal key={stat.label} delay={0.15 + i * 0.08} className="min-w-0">
              <GlassCard className="px-2.5 py-3 text-center sm:px-4 sm:py-4" hover={false}>
                <p className="text-lg font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                </p>
                <p className="mt-0.5 text-[10px] leading-snug text-slate-400 sm:mt-1 sm:text-xs">
                  {stat.label}
                </p>
              </GlassCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
