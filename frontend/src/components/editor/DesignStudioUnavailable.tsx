import { useNavigate } from 'react-router-dom';
import { Laptop, MonitorSmartphone, Tablet } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button } from '@/components/primitives/Button';

export function DesignStudioUnavailable() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background px-6 py-12 text-center">
      <BrandLogo slotKey="emptyStateIcon" className="mb-8" />
      <div className="mb-6 flex items-center justify-center gap-3 text-primary">
        <MonitorSmartphone className="h-8 w-8 opacity-40" aria-hidden />
        <Tablet className="h-10 w-10" aria-hidden />
        <Laptop className="h-8 w-8 opacity-40" aria-hidden />
      </div>
      <h1 className="max-w-md text-2xl font-semibold tracking-tight md:text-3xl">
        Open the design studio on a larger device
      </h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Template editing needs a tablet, laptop, or desktop screen. You can still browse templates,
        manage retailers, and view analytics on this device.
      </p>
      <div className="mt-8 flex w-full max-w-xs flex-col gap-2.5 sm:max-w-none sm:flex-row sm:justify-center">
        <Button className="w-full sm:w-auto" onClick={() => navigate('/manufacturer/templates')}>
          Back to templates
        </Button>
        <Button
          variant="outline"
          className="w-full sm:w-auto"
          onClick={() => navigate('/manufacturer/dashboard')}
        >
          Go to dashboard
        </Button>
      </div>
    </div>
  );
}
