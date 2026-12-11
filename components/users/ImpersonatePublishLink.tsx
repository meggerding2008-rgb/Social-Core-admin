'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { startImpersonation } from '@/lib/impersonation/actions';

type Props = {
  userId: string;
  canImpersonate: boolean;
  /** Shorter label for queue rows */
  compact?: boolean;
};

export function ImpersonatePublishLink({
  userId,
  canImpersonate,
  compact = false,
}: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!canImpersonate) return null;

  const label = compact
    ? 'Impersoneren om te publiceren'
    : 'Impersoneren om te publiceren';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setError(null);
          if (
            !window.confirm(
              'Magic link genereren om als deze gebruiker te publiceren? De link opent niet automatisch.',
            )
          ) {
            return;
          }
          startTransition(async () => {
            const result = await startImpersonation({ userId });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            window.prompt(
              'Kopieer de impersonatie-link (open in apart venster):',
              result.actionLink,
            );
          });
        }}
        className="rounded-[8px] border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-medium text-brand-navy hover:border-brand-accent disabled:opacity-60"
      >
        {pending ? 'Bezig…' : label}
      </button>
      {compact ? (
        <Link
          href={`/users/${userId}#impersonatie`}
          className="text-xs text-brand-accent hover:text-brand-navy"
        >
          Overzicht →
        </Link>
      ) : null}
      {error ? (
        <p className="w-full text-xs text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}