import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { FadeIn } from '@/components/primitives/Motion';
import { Button } from '@/components/primitives/Button';
import { AnalyticsRangeControls } from './AnalyticsRangeControls';
import type { AnalyticsRange } from './useAnalyticsRange';

interface AnalyticsDetailLayoutProps {
  title: string;
  description: string;
  backHref: string;
  range: AnalyticsRange;
  customStart: string;
  customEnd: string;
  onRangeChange: (range: AnalyticsRange) => void;
  onCustomStartChange: (value: string) => void;
  onCustomEndChange: (value: string) => void;
  children: React.ReactNode;
}

export function AnalyticsDetailLayout({
  title,
  description,
  backHref,
  range,
  customStart,
  customEnd,
  onRangeChange,
  onCustomStartChange,
  onCustomEndChange,
  children,
}: AnalyticsDetailLayoutProps) {
  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <Button variant="ghost" size="sm" className="mb-3 -ml-2" asChild>
              <Link to={backHref}>
                <ArrowLeft className="h-4 w-4" /> Back to analytics
              </Link>
            </Button>
            <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
            <p className="mt-1 text-muted-foreground">{description}</p>
          </div>
          <AnalyticsRangeControls
            range={range}
            customStart={customStart}
            customEnd={customEnd}
            onRangeChange={onRangeChange}
            onCustomStartChange={onCustomStartChange}
            onCustomEndChange={onCustomEndChange}
          />
        </div>
      </FadeIn>
      {children}
    </div>
  );
}
