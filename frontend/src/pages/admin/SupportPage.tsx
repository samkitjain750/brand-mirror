import { FadeIn } from '@/components/primitives/Motion';
import { Surface } from '@/components/primitives/Surface';

export default function AdminSupportPage() {
  return (
    <div className="space-y-6">
      <FadeIn>
        <h2 className="text-2xl font-semibold">Support center</h2>
        <p className="text-muted-foreground">
          Ticket inbox for manufacturer and retailer support requests.
        </p>
      </FadeIn>
      <Surface className="p-6 text-sm text-muted-foreground">
        Support tickets (view, reply, close) will be added in the next phase. For now, contact flows
        use <a href="mailto:support@brandmirror.in" className="text-primary hover:underline">support@brandmirror.in</a>.
      </Surface>
    </div>
  );
}
