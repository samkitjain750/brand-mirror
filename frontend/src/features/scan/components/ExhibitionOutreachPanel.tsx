import { useEffect, useState } from 'react';
import { Copy, MessageCircle } from 'lucide-react';
import { Button } from '@/components/primitives/Button';
import { Surface } from '@/components/primitives/Surface';
import {
  buildThankYouMessage,
  buildWhatsAppUrl,
  getScannedPhones,
  phoneMatchKey,
} from '@/features/scan/outreach';
import { OutreachThankYouCard } from '@/features/scan/components/OutreachThankYouCard';
import type { ExhibitionLeadForm } from '@/features/scan/types';
import { toast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

type ExhibitionOutreachPanelProps = {
  lead: ExhibitionLeadForm;
};

function formatGuestAddress(lead: ExhibitionLeadForm): string {
  return [lead.address, lead.city, lead.state, lead.country]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');
}

export function ExhibitionOutreachPanel({ lead }: ExhibitionOutreachPanelProps) {
  const phoneOptions = getScannedPhones(lead);
  const [selectedPhone, setSelectedPhone] = useState(phoneOptions[0] ?? '');
  const [message, setMessage] = useState(() => buildThankYouMessage(lead));

  useEffect(() => {
    setMessage(buildThankYouMessage(lead));
    const options = getScannedPhones(lead);
    setSelectedPhone((current) =>
      options.includes(current) ? current : (options[0] ?? ''),
    );
  }, [
    lead.storeName,
    lead.retailerName,
    lead.firstName,
    lead.lastName,
    lead.phone,
    lead.phone2,
    lead.phone3,
    lead.whatsappNumber,
  ]);

  const storeName = lead.storeName.trim() || lead.retailerName.trim() || 'Retailer';

  const sendMessage = () => {
    const url = buildWhatsAppUrl(selectedPhone, message);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast({ title: 'Message copied' });
    } catch {
      toast({ title: 'Could not copy', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-4">
      <OutreachThankYouCard
        guest={{
          storeName,
          retailerName: lead.retailerName.trim() || storeName,
          phone: selectedPhone || lead.phone.trim(),
          address: formatGuestAddress(lead),
        }}
      />

      <Surface className="space-y-4 p-4 sm:p-5">
        <div>
          <h2 className="text-base font-semibold">Send thank-you message on WhatsApp</h2>
          <p className="text-xs text-muted-foreground">
            For <span className="font-medium text-foreground">{storeName}</span> — share the card
            above, then send this message from House of Print.
          </p>
        </div>

        {phoneOptions.length > 1 ? (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Send to phone
            </label>
            <div className="flex flex-wrap gap-2">
              {phoneOptions.map((phone) => (
                <button
                  key={phoneMatchKey(phone)}
                  type="button"
                  onClick={() => setSelectedPhone(phone)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-sm transition-colors',
                    selectedPhone === phone
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border/60 text-muted-foreground hover:text-foreground',
                  )}
                >
                  {phone}
                </button>
              ))}
            </div>
          </div>
        ) : selectedPhone ? (
          <p className="text-sm text-muted-foreground">
            To: <span className="font-medium text-foreground">{selectedPhone}</span>
          </p>
        ) : (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200/90">
            No phone found on the card — you can still open WhatsApp and pick the contact manually.
          </p>
        )}

        <div>
          <label htmlFor="outreach-message" className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Message preview (editable)
          </label>
          <textarea
            id="outreach-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={10}
            className="min-h-[10rem] w-full resize-y rounded-xl border border-border/60 bg-background/80 px-3 py-2.5 text-sm leading-relaxed text-foreground focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 sm:min-h-[14rem]"
          />
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
          <Button className="w-full gap-2 sm:w-auto" onClick={sendMessage}>
            <MessageCircle className="h-4 w-4" />
            {selectedPhone ? 'Send message on WhatsApp' : 'Open WhatsApp with message'}
          </Button>
          <Button variant="outline" className="w-full gap-2 sm:w-auto" onClick={() => void copyMessage()}>
            <Copy className="h-4 w-4" />
            Copy message
          </Button>
        </div>
      </Surface>
    </div>
  );
}
