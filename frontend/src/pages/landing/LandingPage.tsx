import '@/components/landing/landing.css';
import { motion } from 'framer-motion';
import { LandingBackground } from '@/components/landing/LandingEffects';
import { LandingNav } from '@/components/landing/LandingNav';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { LandingDemoProvider } from '@/components/landing/LandingDemoProvider';
import { LandingHero } from '@/components/landing/sections/LandingHero';
import { LandingTrustedBy } from '@/components/landing/sections/LandingTrustedBy';
import { LandingHowItWorks } from '@/components/landing/sections/LandingHowItWorks';
import { LandingCampaignGallery } from '@/components/landing/sections/LandingCampaignGallery';
import { LandingProductScreens } from '@/components/landing/sections/LandingProductScreens';
import { LandingComparison } from '@/components/landing/sections/LandingComparison';
import { LandingPricing } from '@/components/landing/sections/LandingPricing';
import { LandingTestimonials } from '@/components/landing/sections/LandingTestimonials';
import { LandingCta } from '@/components/landing/sections/LandingCta';

export default function LandingPage() {
  return (
    <LandingDemoProvider>
    <motion.div
      className="landing-page relative min-h-screen overflow-x-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <LandingBackground />
      <LandingNav />
      <main className="relative z-10">
        <LandingHero />
        <LandingTrustedBy />
        <LandingHowItWorks />
        <LandingCampaignGallery />
        <LandingProductScreens />
        <LandingComparison />
        <LandingPricing />
        <LandingTestimonials />
        <LandingCta />
      </main>
      <LandingFooter />
    </motion.div>
    </LandingDemoProvider>
  );
}
