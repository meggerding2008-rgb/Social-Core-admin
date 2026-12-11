'use client';

import Link from 'next/link';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  clearPostPublishErrors,
  setUserPostStatus,
} from '@/lib/user-posts/actions';
import type { FailedPostQueueRow } from '@/lib/queues/queries';
import { formatSupportDateTime } from '@/lib/support/labels';
import { ImpersonatePublishLink } from '@/components/users/ImpersonatePublishLink';

type Props = {
  rows: FailedPostQueueRow[];
  canMutate: boolean;
  canImpersonate: boolean;
};

function userLabel(
  name: string | null | undefined,
  email: string | null | undefined,
): string {
  const n = name?.trim();
  if (n) return n;
  return email?.trim() || 'Onbekende gebruiker';
}

export function FailedPostsQueuePanel({
  rows,
  canMutate,
  canImpersonate,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function runOne(
    row: FailedPostQueueRow,
    action: () => Promise<{ ok: boolean; error?: string }>,
  ) {
    startTransition(async () => {
      await action();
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
              <p className="text-xs text-brand-accent">
                {row.updated_at
                  ? formatSupportDateTime(row.updated_at)
                  : '—'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canMutate ? (
                <>
                  <button
                    type="button"
                    disabled={pending}
                    className="rounded-[8px] border border-brand-border px-2 py-1 text-xs"
                    onClick={() =>
                      runOne(row, () =>
                        setUserPostStatus({
                          userId: row.user_id,
                          postId: row.id,
                          status: 'concept',
                        }),
                      )
                    }
                  >
                    Naar concept
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    className="rounded-[8px] border border-red-200 px-2 py-1 text-xs text-red-800"
                    onClick={() =>
                      runOne(row, () =>
                        clearPostPublishErrors({
                          userId: row.user_id,
                          postId: row.id,
                        }),
                      )
                    }
                  >
                    Fouten wissen
                  </button>
                </>
              ) : null}
              <ImpersonatePublishLink
                userId={row.user_id}
                canImpersonate={canImpersonate}
                compact
              />
            </div>
          </div>
          <p className="mt-2 text-xs text-brand-accent">
            De admin publiceert niet rechtstreeks — gebruik impersonatie in de
            gebruikersapp om opnieuw te publiceren.
          </p>
        </li>
      ))}
    </ul>
  );
}