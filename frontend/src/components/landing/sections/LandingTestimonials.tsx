import { Quote } from 'lucide-react';
import { COMPANY_LOGOS } from '../landingVisuals';
import { GlassCard, Reveal, SectionHeader } from '../shared';

const TESTIMONIALS = [
  {
    quote:
      'We cut campaign launch time from weeks to days. Retailers finally have on-brand assets the moment we publish.',
    author: 'Priya Sharma',
    role: 'Marketing Director',
    company: 'Silverado Jewels',
    highlight: 'Faster campaign launches',
  },
  {
    quote:
      'Adoption across our store network jumped because every location gets personalized creatives without WhatsApp chaos.',
    author: 'Rahul Mehta',
    role: 'Head of Retail Partnerships',
    company: 'Silvorium',
    highlight: 'Better retailer adoption',
  },
  {
    quote:
      'Brand compliance used to be a nightmare. Now every download is from approved templates with our rules baked in.',
    author: 'Anita Desai',
    role: 'Brand Manager',
    company: 'Kiran Fashion',
    highlight: 'Improved brand consistency',
  },
  {
    quote:
      'Our franchise partners download the same Diwali creative with their store name on it — no design team bottleneck.',
    author: 'Vikram Patel',
    role: 'Regional Sales Lead',
    company: 'Metro Retail',
    highlight: 'Scale without extra headcount',
  },
  {
    quote:
      'We onboarded 200 jewellers in a week. Each one had branded posters ready before the festival season started.',
    author: 'Neha Kapoor',
    role: 'Operations Manager',
    company: 'Rajat Gems',
    highlight: 'Rapid retailer onboarding',
  },
  {
    quote:
      'Download and share analytics showed us which stores actually promote campaigns — we finally know what works.',
    author: 'Arjun Singh',
    role: 'Digital Marketing Lead',
    company: 'Vogue Stores',
    highlight: 'Data-driven distribution',
  },
] as const;

type Testimonial = (typeof TESTIMONIALS)[number];

function companyBrand(name: string) {
  return COMPANY_LOGOS.find((c) => c.name === name) ?? COMPANY_LOGOS[0];
}

function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  const brand = companyBrand(testimonial.company);

  return (
    <GlassCard className="flex h-full w-[min(88vw,340px)] shrink-0 flex-col p-6 sm:w-[340px]">
      <div className="flex items-center gap-3">
        <img
          src={brand.image}
          alt={brand.name}
          draggable={false}
          loading="lazy"
          decoding="async"
          className="h-10 w-auto max-w-[4.5rem] shrink-0 object-contain"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{testimonial.company}</p>
          <span className="inline-flex rounded-full bg-[#7B4DFF]/20 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#5BE7FF]">
            {testimonial.highlight}
          </span>
        </div>
      </div>
      <Quote className="mt-4 h-7 w-7 text-[#2F7DFF]/40" />
      <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-300">
        &ldquo;{testimonial.quote}&rdquo;
      </p>
      <div className="mt-6 border-t border-white/8 pt-4">
        <p className="text-sm font-semibold text-white">{testimonial.author}</p>
        <p className="text-xs text-slate-500">{testimonial.role}</p>
      </div>
    </GlassCard>
  );
}

export function LandingTestimonials() {
  const marqueeItems = [...TESTIMONIALS, ...TESTIMONIALS];

  return (
    <section className="relative z-10 overflow-hidden py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeader eyebrow="Customer stories" title="Trusted by marketing teams worldwide" />
        </Reveal>
      </div>

      <div className="relative mt-14">
        <div
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#020b1e] to-transparent sm:w-24"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#020b1e] to-transparent sm:w-24"
          aria-hidden
        />

        <div className="landing-testimonial-track flex w-max gap-6 px-4 sm:px-6">
          {marqueeItems.map((testimonial, index) => (
            <TestimonialCard key={`${testimonial.author}-${index}`} testimonial={testimonial} />
          ))}
        </div>
      </div>
    </section>
  );
}
