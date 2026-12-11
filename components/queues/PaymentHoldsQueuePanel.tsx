'use client';

import Link from 'next/link';
import { useTransition, useState } from 'react';
import { useRouter } from 'next/navigation';
import { clearPostPaymentHold } from '@/lib/user-posts/actions';
import type { PaymentHoldPostRow } from '@/lib/queues/queries';
import { formatSupportDateTime } from '@/lib/support/labels';

type Props = {
  rows: PaymentHoldPostRow[];
  canMutate: boolean;
};

function userLabel(
  name: string | null | undefined,
  email: string | null | undefined,
): string {
  const n = name?.trim();
  if (n) return n;
  return email?.trim() || 'Onbekende gebruiker';
}

export function PaymentHoldsQueuePanel({ rows, canMutate }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function clearHold(row: PaymentHoldPostRow) {
    if (
      !window.confirm(
        `Betalingshold wissen voor “${row.title?.trim() || 'post'}”? Dit herstelt geen abonnement — dat doet de Stripe-webhook.`,
      )
    ) {
      return;
    }
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const result = await clearPostPaymentHold({
        userId: row.user_id,
        postId: row.id,
        confirm: true,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSuccess(result.message ?? 'Hold gewist.');
      router.refresh();
    });
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-card border border-brand-border bg-brand-white px-5 py-10 text-center text-sm text-brand-accent">
        Geen gegevens beschikbaar.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="rounded-[10px] border border-brand-border bg-brand-mist px-3 py-2 text-sm text-brand-navy">
          {success}
        </p>
      ) : null}
      <ul className="overflow-hidden rounded-card border border-brand-border bg-brand-white divide-y divide-brand-border">
        {rows.map((row) => (
          <li key={row.id} className="px-4 py-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <Link
                  href={`/users/${row.user_id}/posts/${row.id}`}
                  className="text-sm font-medium text-brand-navy hover:text-brand-accent"
                >
                  {row.title?.trim() || 'Zonder titel'}
                </Link>
                <p className="text-xs text-brand-accent">
                  {userLabel(row.users?.name, row.users?.email)} ·{' '}
                  {row.status ?? 'onbekend'}
                </p>
                <p className="text-xs text-amber-800">
                  hold{' '}
                  {row.payment_hold_at
                    ? formatSupportDateTime(row.payment_hold_at)
                    : '—'}
                </p>
              </div>
              {canMutate ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => clearHold(row)}
                  className="rounded-[8px] border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-950 disabled:opacity-60"
                >
                  Hold wissen
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
