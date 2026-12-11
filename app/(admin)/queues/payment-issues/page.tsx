import Link from 'next/link';
import {
  ForbiddenAdminError,
  requireAdmin,
} from '@/lib/auth/require-admin';
import { canViewBilling } from '@/lib/auth/permissions';
import { listPaymentIssueSubscriptions } from '@/lib/queues/queries';
import { formatSupportDateTime } from '@/lib/support/labels';

export const dynamic = 'force-dynamic';

function userLabel(
  name: string | null | undefined,
  email: string | null | undefined,
): string {
  const n = name?.trim();
  if (n) return n;
  return email?.trim() || 'Onbekende gebruiker';
}

export default async function PaymentIssuesQueuePage() {
  const admin = await requireAdmin();
  if (!canViewBilling(admin.profile.role)) throw new ForbiddenAdminError();

  const { rows, error } = await listPaymentIssueSubscriptions();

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
          Betaalproblemen
        </h1>
        <p className="mt-1 text-sm text-brand-accent">
          Abonnementen met paused, past_due, unpaid of incomplete status.
        </p>
      </div>

      {error ? (
        <div className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      {rows.length === 0 ? (
        <div className="rounded-card border border-brand-border bg-brand-white px-5 py-10 text-center text-sm text-brand-accent">
          Geen gegevens beschikbaar.
        </div>
      ) : (
        <ul className="overflow-hidden rounded-card border border-brand-border bg-brand-white divide-y divide-brand-border">
          {rows.map((row) => (
            <li key={row.id}>
              <Link
                href={`/users/${row.user_id}/billing`}
                className="block px-4 py-4 hover:bg-brand-mist/70"
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-brand-navy">
                      {userLabel(row.users?.name, row.users?.email)}
                    </p>
                    <p className="text-xs text-brand-accent">
                      {row.users?.company?.trim()
                        ? `${row.users.company} · `
                        : ''}
                      {row.tier ?? 'pakket onbekend'} · {row.status ?? '—'}
                    </p>
                  </div>
                  <p className="text-xs text-brand-accent sm:text-right">
                    {row.updated_at
                      ? formatSupportDateTime(row.updated_at)
                      : '—'}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}