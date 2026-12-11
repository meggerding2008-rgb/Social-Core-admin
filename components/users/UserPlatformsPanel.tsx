'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { disconnectPlatformConnection } from '@/lib/user-platforms/actions';
import type { SafePlatformConnectionRow } from '@/lib/user-platforms/queries';
import { formatSupportDateTime } from '@/lib/support/labels';

type Props = {
  userId: string;
  rows: SafePlatformConnectionRow[];
  canDisconnect: boolean;
};

export function UserPlatformsPanel({ userId, rows, canDisconnect }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function disconnect(connectionId: string, platform: string) {
    if (
      !window.confirm(
        `Platformkoppeling «${platform}» definitief verwijderen? Tokens worden niet getoond in admin.`,
      )
    ) {
      return;
    }
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await disconnectPlatformConnection({
        userId,
        connectionId,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage(result.message ?? 'Verwijderd.');
      router.refresh();
    });
  }

  if (rows.length === 0) {
    return (
      <p className="text-sm text-brand-accent">Geen platformkoppelingen.</p>
    );
  }

  return (
    <div className="space-y-3">
      {error ? (
        <div className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}
      {message ? (
        <div className="rounded-card border border-brand-border bg-brand-mist px-4 py-3 text-sm text-brand-navy">
          {message}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-card border border-brand-border">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-brand-border bg-brand-cream/40 text-xs uppercase tracking-wide text-brand-accent">
            <tr>
              <th className="px-3 py-2">Platform</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Account</th>
              <th className="px-3 py-2">Bijgewerkt</th>
              <th className="px-3 py-2">Laatste fout</th>
              {canDisconnect ? <th className="px-3 py-2" /> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border text-brand-navy">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="px-3 py-2">{row.platform}</td>
                <td className="px-3 py-2">{row.status ?? '—'}</td>
                <td className="px-3 py-2">{row.account_name ?? '—'}</td>
                <td className="px-3 py-2">
                  {row.updated_at
                    ? formatSupportDateTime(row.updated_at)
                    : row.connected_at
                      ? formatSupportDateTime(row.connected_at)
                      : '—'}
                </td>
                <td className="px-3 py-2 text-xs text-red-800">
                  {row.last_error ?? '—'}
                </td>
                {canDisconnect ? (
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => disconnect(row.id, row.platform)}
                      className="rounded-[8px] border border-red-200 px-2 py-1 text-xs text-red-800 hover:bg-red-50 disabled:opacity-60"
                    >
                      Ontkoppelen
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-brand-accent">
        OAuth-tokens worden nooit in admin getoond. Gebruik impersonatie om opnieuw
        te koppelen in de gebruikersapp.
      </p>
    </div>
  );
}