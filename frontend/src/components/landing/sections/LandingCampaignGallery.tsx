import { LANDING_CREATIVES } from '../landingVisuals';
import { GlassCard, Reveal, SectionHeader } from '../shared';

export function LandingCampaignGallery() {
  return (
    <section id="gallery" className="relative z-10 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeader
            eyebrow="Real campaigns"
            title="Co-branded creatives your retailers actually use"
            description="See the kinds of festival sales, openings, and collections brands publish through Brand Mirror."
          />
        </Reveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {LANDING_CREATIVES.map((campaign, i) => (
            <Reveal key={campaign.id} delay={i * 0.06}>
              <GlassCard className="group overflow-hidden p-0">
                <div className="relative overflow-hidden bg-[#0B1730]">
                  <img
                    src={campaign.image}
                    alt={campaign.name}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                    className="block w-full h-auto transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#020B1E] to-transparent p-4 pt-12">
                    <p className="font-semibold text-white">{campaign.name}</p>
                    <p className="mt-1 text-xs text-slate-400">{campaign.retailers} retailers</p>
                  </div>
                </div>
              </GlassCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
