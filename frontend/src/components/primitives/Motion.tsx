import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function PageTransition({ children }: { children: ReactNode }) {
  return <div className="animate-page-enter">{children}</div>;
}

export function FadeIn({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <div
      className={cn('animate-fade-in-up', className)}
      style={{ animationDelay: `${delay}s` }}
    >
      {children}
    </div>
  );
}

export function HoverLift({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn('transition-transform duration-200 hover:-translate-y-1 active:scale-[0.99]', className)}>{children}</div>;
}
