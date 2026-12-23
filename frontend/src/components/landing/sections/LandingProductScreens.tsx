import type { ReactNode } from 'react';
import { Check, Download, TrendingUp } from 'lucide-react';
import { HERO_CAMPAIGN, LANDING_TEMPLATES } from '../landingVisuals';
import { LandingBrowserFrame } from '../LandingBrowserFrame';
import { GlassCard, Reveal, SectionHeader } from '../shared';

function ScreenSection({
  eyebrow,
  title,
  description,
  children,
  reverse = false,
  delay = 0,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  reverse?: boolean;
  delay?: number;
}) {
  return (
    <Reveal delay={delay} className="mt-20 first:mt-14">
      <div
        className={`grid items-center gap-10 lg:grid-cols-2 lg:gap-16 ${reverse ? 'lg:[&>*:first-child]:order-2' : ''}`}
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5BE7FF]/90">{eyebrow}</p>
          <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h3>
          <p className="mt-4 text-base leading-relaxed text-slate-400">{description}</p>
        </div>
        <div>{children}</div>
      </div>
    </Reveal>
  );
}

function ManufacturerScreen() {
  return (
    <LandingBrowserFrame url="brandmirror.app/manufacturer">
      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-white">Campaigns</p>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-medium text-emerald-400">
            3 live
          </span>
        </div>
        <div className="flex gap-4 rounded-xl border border-white/10 bg-white/5 p-3">
          <img
            src={HERO_CAMPAIGN.image}
            alt=""
            className="h-20 w-16 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-white">{HERO_CAMPAIGN.name}</p>
            <p className="mt-1 text-xs text-slate-400">
              {HERO_CAMPAIGN.retailers} retailers · {HERO_CAMPAIGN.downloads} downloads
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF]" />
            </div>
          </div>
          <TrendingUp className="h-4 w-4 shrink-0 text-emerald-400" />
        </div>
        {LANDING_TEMPLATES.slice(1).map((t) => (
          <div
            key={t.name}
            className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[0.03] p-3"
          >
            <div className="h-12 w-10 shrink-0 overflow-hidden rounded-md bg-[#0B1730]">
              <img src={t.image} alt="" className="h-full w-full object-cover object-center" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{t.name}</p>
              <p className="text-[10px] text-slate-500">{t.retailers} retailers</p>
            </div>
          </div>
        ))}
      </div>
    </LandingBrowserFrame>
  );
}

function RetailerScreen() {
  const checks = ['Logo applied', 'Store name applied', 'Ready to download'];

  return (
    <LandingBrowserFrame url="brandmirror.app/retailer">
      <div className="p-5 sm:p-6">
        <GlassCard className="overflow-hidden p-0" hover={false}>
          <div className="border-b border-white/10 px-4 py-3">
            <p className="font-semibold text-white">Festival Sale</p>
            <div className="mt-2 h-px w-full bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF]" />
          </div>
          <div className="relative aspect-[5/4] bg-[#0B1730]">
            <img
              src={HERO_CAMPAIGN.image}
              alt={HERO_CAMPAIGN.name}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          </div>
          <div className="space-y-2 px-4 py-3">
            {checks.map((label) => (
              <p key={label} className="flex items-center gap-2 text-xs text-slate-300">
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                {label}
              </p>
            ))}
          </div>
          <div className="border-t border-white/10 p-3">
            <button
              type="button"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF] py-2.5 text-xs font-semibold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Download creative
            </button>
          </div>
        </GlassCard>
      </div>
    </LandingBrowserFrame>
  );
}

function TemplatesScreen() {
  return (
    <LandingBrowserFrame url="brandmirror.app/templates">
      <div className="grid gap-3 p-5 sm:grid-cols-3 sm:p-6">
        {LANDING_TEMPLATES.map((t) => (
          <div
            key={t.name}
            className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]"
          >
            <div className="relative aspect-[4/5] bg-[#0B1730]">
              <img
                src={t.image}
                alt={t.name}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            </div>
            <div className="px-3 py-2.5">
              <p className="text-sm font-semibold text-white">{t.name}</p>
              <p className="text-[10px] text-slate-500">{t.retailers} retailers</p>
            </div>
          </div>
        ))}
      </div>
    </LandingBrowserFrame>
  );
}

export function LandingProductScreens() {
  return (
    <section id="showcase" className="relative z-10 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeader
            eyebrow="Inside the platform"
            title="Built for manufacturers and retailers"
            description="Real workflows — not empty placeholders. Every screen shows actual campaigns and assets."
          />
        </Reveal>

        <ScreenSection
          eyebrow="Manufacturer dashboard"
          title="Publish and track every campaign"
          description="See which retailers received each creative, monitor downloads, and manage your full template library from one command center."
        >
          <ManufacturerScreen />
        </ScreenSection>

        <ScreenSection
          eyebrow="Retailer dashboard"
          title="Download ready-to-share creatives"
          description="Retailers open a personalized preview with their logo and store details already applied — then download or share in one click."
          reverse
        >
          <RetailerScreen />
        </ScreenSection>

        <ScreenSection
          eyebrow="Templates"
          title="Visual template gallery"
          description="Browse published campaigns with real thumbnails and retailer reach — so teams pick the right creative instantly."
        >
          <TemplatesScreen />
        </ScreenSection>
      </div>
    </section>
  );
}
