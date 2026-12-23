import { COMPANY_LOGOS } from '@/components/landing/landingVisuals';
import { cn } from '@/lib/utils';

type CompanyLogo = (typeof COMPANY_LOGOS)[number];

function LogoMarqueeCard({ company }: { company: CompanyLogo }) {
  return (
    <article
      className={cn(
        'logo-marquee__card group/card flex shrink-0 flex-col items-center justify-center gap-1 sm:gap-1.5',
        'rounded-xl border border-white/[0.08] px-2 py-2 sm:rounded-2xl sm:px-2.5 sm:py-2.5',
        'bg-[rgba(12,18,40,0.72)] backdrop-blur-md',
        'transition-all duration-[250ms] ease-out',
        'hover:scale-[1.03] hover:border-[#5BE7FF]/30',
        'hover:shadow-[0_0_32px_-8px_rgba(47,125,255,0.45),0_0_48px_-12px_rgba(123,77,255,0.35)]',
      )}
    >
      <img
        src={company.image}
        alt={company.name}
        draggable={false}
        loading="lazy"
        decoding="async"
        width={96}
        height={96}
        className="max-h-10 max-w-10 object-contain sm:max-h-12 sm:max-w-12 transition-transform duration-[250ms] group-hover/card:scale-[1.02]"
      />
      <p className="w-full truncate text-center text-[10px] font-medium text-slate-400 transition-colors duration-[250ms] group-hover/card:text-slate-300 sm:text-xs">
        {company.name}
      </p>
    </article>
  );
}

export function LogoMarquee({ logos = COMPANY_LOGOS }: { logos?: readonly CompanyLogo[] }) {
  const marqueeItems = [...logos, ...logos];

  return (
    <div className="logo-marquee relative mt-10 sm:mt-12">
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#020b1e] to-transparent sm:w-16 lg:w-24"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#020b1e] to-transparent sm:w-16 lg:w-24"
        aria-hidden
      />

      <div className="logo-marquee__viewport mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="logo-marquee__track" aria-hidden={false}>
          {marqueeItems.map((company, index) => (
            <LogoMarqueeCard key={`${company.name}-${index}`} company={company} />
          ))}
        </div>
      </div>
    </div>
  );
}
