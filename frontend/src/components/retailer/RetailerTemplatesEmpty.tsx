import { Palette } from 'lucide-react';
import { Surface } from '@/components/primitives/Surface';
import { Button } from '@/components/primitives/Button';
import { toast } from '@/components/ui/use-toast';

export function RetailerTemplatesEmpty({ manufacturerName }: { manufacturerName?: string }) {
  const name = manufacturerName?.trim() || 'your manufacturer';

  return (
    <Surface padding="lg" className="flex flex-col items-center py-14 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-3xl">
        <Palette className="h-8 w-8 text-primary" aria-hidden />
      </div>
      <h3 className="mt-6 text-lg font-semibold">No templates assigned yet</h3>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        {name} hasn&apos;t shared any co-branded creatives with you yet. Check back soon or reach out
        to request new campaigns.
      </p>
      <Button
        variant="outline"
        className="mt-8"
        onClick={() =>
          toast({
            title: 'Contact your manufacturer',
            description: `Ask ${name} to publish templates for your store.`,
          })
        }
      >
        Contact Manufacturer
      </Button>
    </Surface>
  );
}
