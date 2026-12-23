import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { productName } from '@/design-system/brand';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { LandingPrimaryButton, LandingSecondaryButton } from './shared';
import { useLandingDemo } from './LandingDemoProvider';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#gallery', label: 'Campaigns' },
  { href: '#showcase', label: 'Product' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#contact', label: 'Contact' },
] as const;

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const { openRequestDemo } = useLandingDemo();

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.06] bg-[#020B1E]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center">
          <BrandLogo
            variant="logoWhite"
            blendOnDark
            alt={productName}
            className="h-8 w-auto max-w-[9.5rem]"
          />
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm text-slate-400 transition-colors hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <LandingSecondaryButton href="/login">Login</LandingSecondaryButton>
          <LandingPrimaryButton onClick={openRequestDemo}>Get a Demo</LandingPrimaryButton>
        </div>

        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-white md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <div
        className={cn(
          'border-t border-white/[0.06] bg-[#020B1E]/95 px-4 pb-4 pt-2 backdrop-blur-xl md:hidden',
          open ? 'block' : 'hidden',
        )}
      >
        <nav className="flex flex-col gap-1">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2.5 text-sm text-slate-300 hover:bg-white/5"
              onClick={() => setOpen(false)}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="mt-3 flex flex-col gap-2">
          <LandingSecondaryButton href="/login" className="w-full">
            Login
          </LandingSecondaryButton>
          <LandingPrimaryButton onClick={() => { setOpen(false); openRequestDemo(); }} className="w-full">
            Get a Demo
          </LandingPrimaryButton>
        </div>
      </div>
    </header>
  );
}
