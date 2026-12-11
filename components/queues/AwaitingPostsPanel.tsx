'use client';

import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  archiveUserPost,
  setUserPostStatus,
} from '@/lib/user-posts/actions';
import type { AwaitingPostQueueRow } from '@/lib/queues/queries';
import { formatSupportDateTime } from '@/lib/support/labels';

type Props = {
  rows: AwaitingPostQueueRow[];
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

export function AwaitingPostsPanel({ rows, canMutate }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const allIds = useMemo(() => rows.map((r) => r.id), [rows]);
  const allChecked = rows.length > 0 && selected.size === rows.length;

  function toggleAll() {
    setSelected(allChecked ? new Set() : new Set(allIds));
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function runBulk(
    action: (row: AwaitingPostQueueRow) => Promise<{ ok: boolean; error?: string }>,
  ) {
    const targets = rows.filter((r) => selected.has(r.id));
    if (targets.length === 0) {
      setError('Selecteer minstens één post.');
      return;
    }
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      let failed = 0;
      for (const row of targets) {
        const result = await action(row);
        if (!result.ok) failed += 1;
      }
      if (failed > 0) {
        setError(`${failed} van ${targets.length} acties mislukt.`);
      } else {
        setSuccess(`${targets.length} post(s) bijgewerkt.`);
        setSelected(new Set());
      }
      router.refresh();
    });
  }

  function runOne(
    row: AwaitingPostQueueRow,
    action: () => Promise<{ ok: boolean; error?: string; message?: string }>,
  ) {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.error ?? 'Actie mislukt.');
        return;
      }
      setSuccess(result.message ?? 'Opgeslagen.');
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      {error ? (
        <div className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}
      {success ? (
        <div className="rounded-card border border-brand-border bg-brand-mist px-4 py-3 text-sm text-brand-navy">
          {success}
        </div>
      ) : null}

      {canMutate && rows.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-card border border-brand-border bg-brand-white px-4 py-3">
          <label className="flex items-center gap-2 text-xs text-brand-navy">
            <input
              type="checkbox"
              checked={allChecked}
              onChange={toggleAll}
              disabled={pending}
            />
            Alles selecteren ({selected.size}/{rows.length})
          </label>
          <button
            type="button"
            disabled={pending || selected.size === 0}
            onClick={() =>
              runBulk((row) =>
                setUserPostStatus({
                  userId: row.user_id,
                  postId: row.id,
                  status: 'goedgekeurd',
                }),
              )
            }
            className="rounded-[8px] border border-brand-navy bg-brand-navy px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-accent disabled:opacity-60"
          >
            Bulk goedkeuren
          </button>
          <button
            type="button"
            disabled={pending || selected.size === 0}
            onClick={() => {
              if (
                !window.confirm(
                  `Geselecteerde posts (${selected.size}) archiveren?`,
                )
              ) {
                return;
              }
              runBulk((row) =>
                archiveUserPost({ userId: row.user_id, postId: row.id }),
              );
            }}
            className="rounded-[8px] border border-brand-border px-3 py-1.5 text-xs text-brand-navy hover:border-brand-accent disabled:opacity-60"
          >
            Bulk archiveren
          </button>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <div className="rounded-card border border-brand-border bg-brand-white px-5 py-10 text-center text-sm text-brand-accent">
          Geen gegevens beschikbaar.
        </div>
      ) : (
        <ul className="overflow-hidden rounded-card border border-brand-border bg-brand-white divide-y divide-brand-border">
          {rows.map((row) => (
            <li key={row.id} className="px-4 py-4">
              <div className="flex flex-wrap items-start gap-3">
                {canMutate ? (
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={selected.has(row.id)}
                    onChange={() => toggleOne(row.id)}
                    disabled={pending}
                    aria-label={`Selecteer ${row.title ?? 'post'}`}
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/users/${row.user_id}/posts/${row.id}`}
                    className="truncate text-sm font-medium text-brand-navy hover:text-brand-accent"
                  >
                    {row.title?.trim() || 'Zonder titel'}
                  </Link>
                  <p className="text-xs text-brand-accent">
                    {userLabel(row.users?.name, row.users?.email)} ·{' '}
                    {row.status ?? 'onbekend'}
                    {row.scheduled_for
                      ? ` · gepland ${formatSupportDateTime(row.scheduled_for)}`
                      : ''}
                  </p>
                  <p className="text-xs text-brand-accent">
                    {formatSupportDateTime(row.created_at)}
                  </p>
                </div>
                {canMutate ? (
                  <div className="flex flex-wrap gap-2">
                    {row.status === 'concept' ? (
                      <button
                        type="button"
                        disabled={pending}
                        className="rounded-[8px] border border-brand-border px-2 py-1 text-xs"
                        onClick={() =>
                          runOne(row, () =>
                            setUserPostStatus({
                              userId: row.user_id,
                              postId: row.id,
                              status: 'goedgekeurd',
                            }),
                          )
                        }
                      >
                        Goedkeuren
                      </button>
                    ) : null}
                    {row.status === 'goedgekeurd' ? (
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
                        Concept
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}