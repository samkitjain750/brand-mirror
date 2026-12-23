import { Reveal, LandingPrimaryButton, LandingSecondaryButton } from '../shared';
import { useLandingDemo } from '../LandingDemoProvider';
import {
  contactEmail,
  contactMailto,
  contactPhoneDisplay,
  contactTel,
} from '@/design-system/brand';

export function LandingCta() {
  const { openRequestDemo } = useLandingDemo();
  return (
    <section id="contact" className="relative z-10 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-[#2F7DFF]/25 bg-gradient-to-br from-[#2F7DFF]/15 via-[#0B1730] to-[#7B4DFF]/15 px-8 py-16 text-center sm:px-16 sm:py-20">
            <div
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(47,125,255,0.25),transparent_65%)]"
              aria-hidden
            />
            <div className="relative">
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Ready to Scale Your Retail Marketing?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-slate-400">
                Join manufacturers who distribute co-branded campaigns to hundreds of retailers — instantly
                and on-brand.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <LandingPrimaryButton onClick={openRequestDemo}>
                  Request Demo
                </LandingPrimaryButton>
                <LandingSecondaryButton href="/login">Login</LandingSecondaryButton>
              </div>
              <p className="mt-6 text-sm text-slate-500">
                Or email us at{' '}
                <a href={contactMailto} className="text-[#5BE7FF] hover:underline">
                  {contactEmail}
                </a>
                {' · '}
                <a href={contactTel} className="text-[#5BE7FF] hover:underline">
                  {contactPhoneDisplay}
                </a>
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
