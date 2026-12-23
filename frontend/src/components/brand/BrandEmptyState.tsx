import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Surface } from '@/components/primitives/Surface';
import { cn } from '@/lib/utils';

type BrandEmptyStateProps = {
  title: string;
  description: ReactNode;
  action?: ReactNode;
  className?: string;
};

export function BrandEmptyState({ title, description, action, className }: BrandEmptyStateProps) {
  return (
    <Surface padding="lg" className={cn('py-16 text-center', className)}>
      <BrandLogo slotKey="emptyStateIcon" blendOnDark glow className="mx-auto" />
      <h3 className="mt-5 text-lg font-semibold tracking-tight">{title}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </Surface>
  );
}
