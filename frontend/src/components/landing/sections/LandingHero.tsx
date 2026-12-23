import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { productTagline } from '@/design-system/brand';
import { HeroCampaignShowcase } from '../HeroCampaignShowcase';
import { LandingPrimaryButton, Reveal } from '../shared';
import { useLandingDemo } from '../LandingDemoProvider';

export function LandingHero() {
  const { openRequestDemo } = useLandingDemo();
  return (
    <section className="relative flex flex-col justify-start overflow-x-hidden pb-12 pt-16 sm:min-h-screen sm:justify-center sm:pb-0">
      <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-12 px-4 py-10 sm:gap-12 sm:px-6 sm:py-20 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-8 lg:py-28">
        <Reveal>
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#5BE7FF]/90">
            {productTagline}
          </p>
          <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">
            Publish Once.{' '}
            <span className="landing-gradient-text">Distribute Everywhere.</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-400 sm:mt-6 sm:text-lg">
            Manage co-branded marketing assets, campaigns, and retailer distribution from a single
            platform.
          </p>
          <div className="mt-7 sm:mt-8">
            <LandingPrimaryButton onClick={openRequestDemo} className="w-full sm:w-auto">
              Get a Demo
            </LandingPrimaryButton>
          </div>
        </Reveal>

        <Reveal delay={0.12} className="relative mx-auto mt-4 w-full sm:mt-0 lg:max-w-none">
          <HeroCampaignShowcase />
        </Reveal>
      </div>

      <motion.a
        href="#trusted"
        className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 text-slate-500 transition-colors hover:text-white sm:bottom-8 sm:block"
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
        aria-label="Scroll to content"
      >
        <ArrowDown className="h-5 w-5" />
      </motion.a>
    </section>
  );
}
