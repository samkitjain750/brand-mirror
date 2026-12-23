import { motion } from 'framer-motion';
import { BarChart3, Sparkles, Zap } from 'lucide-react';
import { productName } from '@/design-system/brand';

const FEATURES = [
  {
    icon: Sparkles,
    title: 'Retailer Personalization',
    description: 'Auto-apply each store’s logo, name, and details on every co-branded asset.',
  },
  {
    icon: Zap,
    title: 'Instant Distribution',
    description: 'Publish once and push campaigns to your entire retailer network in seconds.',
  },
  {
    icon: BarChart3,
    title: 'Performance Analytics',
    description: 'Track downloads, shares, and engagement across every partner location.',
  },
] as const;

function FloatingShape({
  className,
  delay = 0,
}: {
  className: string;
  delay?: number;
}) {
  return (
    <motion.div
      aria-hidden
      className={className}
      animate={{ y: [0, -14, 0], rotate: [0, 6, 0], opacity: [0.35, 0.55, 0.35] }}
      transition={{ duration: 9 + delay, repeat: Infinity, ease: 'easeInOut', delay }}
    />
  );
}

export function LoginVisualPanel() {
  return (
    <div className="relative hidden min-h-screen overflow-hidden bg-[#020817] lg:flex lg:flex-col lg:justify-between">
      <div className="pointer-events-none absolute inset-0 login-grid-pattern" />
      <div className="pointer-events-none absolute inset-0 login-ambient-gradient" />

      <FloatingShape
        delay={0}
        className="absolute left-[12%] top-[18%] h-24 w-24 rotate-12 rounded-3xl border border-[#2F7DFF]/25 bg-gradient-to-br from-[#2F7DFF]/20 to-transparent backdrop-blur-sm"
      />
      <FloatingShape
        delay={1.2}
        className="absolute right-[14%] top-[32%] h-16 w-16 -rotate-6 rounded-2xl border border-[#7B4DFF]/30 bg-[#7B4DFF]/10"
      />
      <FloatingShape
        delay={2.4}
        className="absolute bottom-[28%] left-[20%] h-20 w-20 rotate-45 rounded-xl border border-[#5BE7FF]/20 bg-gradient-to-tr from-[#7B4DFF]/15 to-[#2F7DFF]/10"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(47,125,255,0.18)_0%,transparent_68%)] blur-3xl"
      />

      <div className="relative z-10 flex flex-1 flex-col justify-center px-12 py-16 xl:px-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-xl"
        >
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-[#5BE7FF]/90">
            {productName}
          </p>
          <h1 className="text-[2.75rem] font-bold leading-[1.1] tracking-tight text-white xl:text-5xl">
            Publish Once.
            <br />
            <span className="text-gradient">Reach Every Retailer.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-300/90">
            Create, customize, and distribute co-branded marketing campaigns across your retailer
            network.
          </p>

          <ul className="mt-12 space-y-6">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.li
                  key={feature.title}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + index * 0.1, duration: 0.5 }}
                  className="flex gap-4"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 shadow-[0_0_24px_-8px_rgba(47,125,255,0.5)]">
                    <Icon className="h-5 w-5 text-[#2F7DFF]" strokeWidth={1.75} />
                  </div>
                  <div>
                    <p className="font-semibold text-white">{feature.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-400">{feature.description}</p>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        </motion.div>
      </div>

      <p className="relative z-10 px-12 pb-8 text-xs text-slate-500 xl:px-20">
        Trusted by manufacturers and retailer networks worldwide.
      </p>
    </div>
  );
}
