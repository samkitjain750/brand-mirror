import { FadeIn } from '@/components/primitives/Motion';
import { Surface } from '@/components/primitives/Surface';

export default function AdminAuditPage() {
  return (
    <div className="space-y-6">
      <FadeIn>
        <h2 className="text-2xl font-semibold">Audit logs</h2>
        <p className="text-muted-foreground">
          Platform actions are recorded automatically. Recent events also appear on the dashboard.
        </p>
      </FadeIn>
      <Surface className="p-6 text-sm text-muted-foreground">
        Full audit log browser with filters (manufacturer created, password reset, template published)
        is planned for the next phase. Manufacturer create/update actions are already being logged.
      </Surface>
    </div>
  );
}
