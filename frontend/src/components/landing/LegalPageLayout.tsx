import '@/components/landing/landing.css';
import { useEffect, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { productName } from '@/design-system/brand';

export function LegalPageLayout({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="landing-page relative min-h-screen">
      <div
        className="pointer-events-none fixed inset-0 bg-[#020B1D]"
        aria-hidden
        style={{
          background:
            'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(47,125,255,0.12), transparent 55%), #020B1D',
        }}
      />

      <div className="relative z-10 mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-slate-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {productName}
          </Link>

          <div className="mt-8 flex items-center gap-3">
            <img src="/brand/logo.webp" alt="" className="h-10 w-10 rounded-xl" />
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>
              <p className="mt-1 text-sm text-slate-500">Last updated: {updated}</p>
            </div>
          </div>

          <article className="landing-glass mt-10 space-y-6 rounded-2xl p-6 sm:p-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-white [&_h2]:mt-8 [&_h2]:first:mt-0 [&_p]:text-sm [&_p]:leading-relaxed [&_p]:text-slate-400 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:text-sm [&_ul]:text-slate-400 [&_a]:text-[#5BE7FF] [&_a]:hover:underline">
            {children}
          </article>

          <p className="mt-10 text-center text-xs text-slate-600">
            © {new Date().getFullYear()} {productName}. Questions?{' '}
            <a href="mailto:support@brandmirror.in" className="text-slate-500 hover:text-[#5BE7FF]">
              support@brandmirror.in
            </a>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
