import Link from 'next/link';
import {
  ForbiddenAdminError,
  requireAdmin,
} from '@/lib/auth/require-admin';
import { canManagePosts } from '@/lib/auth/permissions';
import { getSchedulerDiagnostics } from '@/lib/queues/queries';

export const dynamic = 'force-dynamic';

export default async function SchedulerDiagnosePage() {
  const admin = await requireAdmin();
  if (!canManagePosts(admin.profile.role)) throw new ForbiddenAdminError();

  const { stats, error } = await getSchedulerDiagnostics();

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <Link
          href="/queues"
          className="text-xs font-medium text-brand-accent hover:text-brand-navy"
        >
          ← Wachtrijen
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-brand-navy">
          Plannerdiagnose
        </h1>
        <p className="mt-1 text-sm text-brand-accent">
          Alleen-lezen tellingen voor geplande posts en betalingsholds. Geen
          jobs starten vanuit admin.
        </p>
      </div>

      {error ? (
        <div className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <dl className="grid gap-3 sm:grid-cols-3">
        {[
          [
            'Gepland — verstreken',
            stats.overdueScheduled,
            'status gepland met scheduled_for in het verleden',
          ],
          [
            'Gepland — komende 24 uur',
            stats.dueNext24h,
            'status gepland tussen nu en +24u',
          ],
          [
            'Met betalingshold',
            stats.withPaymentHold,
            'payment_hold_at is gezet',
          ],
        ].map(([label, value, hint]) => (
          <div
            key={String(label)}
            className="rounded-card border border-brand-border bg-brand-white p-5"
          >
            <dt className="text-xs uppercase tracking-wide text-brand-accent">
              {label}
            </dt>
            <dd className="mt-2 text-3xl font-semibold text-brand-navy">
              {value}
            </dd>
            <p className="mt-2 text-xs text-brand-accent">{hint}</p>
          </div>
        ))}
      </dl>

      <div className="rounded-card border border-brand-border bg-brand-mist px-4 py-3 text-sm text-brand-navy">
        Handmatige sync of job-trigger is niet geconfigureerd in deze admin.
        Controleer de scheduler in de gebruikersapp of infrastructure.
      </div>
    </div>
  );
}