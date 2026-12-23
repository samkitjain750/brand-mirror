import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface SurfaceProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
}

const paddingMap = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

export function Surface({ children, className, hover, padding = 'md', onClick }: SurfaceProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-2xl border border-border/80 bg-surface-elevated shadow-sm',
        hover && 'transition-all duration-300 hover:border-border hover:shadow-md',
        paddingMap[padding],
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = 'default',
  className,
}: {
  children: ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'accent';
  className?: string;
}) {
  const variants = {
    default: 'bg-secondary text-secondary-foreground',
    success: 'bg-success/15 text-success',
    warning: 'bg-warning/15 text-warning',
    danger: 'bg-destructive/15 text-destructive',
    accent: 'bg-accent-brand/15 text-accent-brand',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-medium',
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
