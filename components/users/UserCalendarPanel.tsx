'use client';

import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { rescheduleUserPost } from '@/lib/user-posts/actions';
import { postStatusLabel, type UserPostRow } from '@/lib/user-posts/types';

type Props = {
  userId: string;
  rows: UserPostRow[];
  month: string;
  canMutate: boolean;
};

const WEEKDAYS = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'];

function parseMonth(month: string): { year: number; monthIndex: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) {
    const now = new Date();
    return { year: now.getFullYear(), monthIndex: now.getMonth() };
  }
  return {
    year: Number(match[1]),
    monthIndex: Number(match[2]) - 1,
  };
}

function monthHref(userId: string, year: number, monthIndex: number) {
  const m = String(monthIndex + 1).padStart(2, '0');
  return `/users/${userId}/calendar?month=${year}-${m}`;
}

function toLocalDateInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

export function UserCalendarPanel({
  userId,
  rows,
  month,
  canMutate,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<string | null>(null);
  const [when, setWhen] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { year, monthIndex } = parseMonth(month);
  const label = new Date(year, monthIndex, 1).toLocaleDateString('nl-NL', {
    month: 'long',
    year: 'numeric',
  });

  const postsByDay = useMemo(() => {
    const map = new Map<number, UserPostRow[]>();
    for (const row of rows) {
      if (!row.scheduled_for) continue;
      const d = new Date(row.scheduled_for);
      if (
        d.getFullYear() !== year ||
        d.getMonth() !== monthIndex
      ) {
        continue;
      }
      const day = d.getDate();
      const list = map.get(day) ?? [];
      list.push(row);
      map.set(day, list);
    }
    return map;
  }, [rows, year, monthIndex]);

  const firstWeekday = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const prev = monthHref(
    userId,
    monthIndex === 0 ? year - 1 : year,
    monthIndex === 0 ? 11 : monthIndex - 1,
  );
  const next = monthHref(
    userId,
    monthIndex === 11 ? year + 1 : year,
    monthIndex === 11 ? 0 : monthIndex + 1,
  );

  function saveReschedule(postId: string) {
    if (!when) return;
    setError(null);
    startTransition(async () => {
      const result = await rescheduleUserPost({
        userId,
        postId,
        scheduledFor: when,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEditing(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold capitalize text-brand-navy">
          {label}
        </h3>
        <div className="flex gap-2 text-sm">
          <Link
            href={prev}
            className="rounded-[8px] border border-brand-border px-3 py-1 text-brand-navy hover:border-brand-accent"
          >
            ← Vorige
          </Link>
          <Link
            href={next}
            className="rounded-[8px] border border-brand-border px-3 py-1 text-brand-navy hover:border-brand-accent"
          >
            Volgende →
          </Link>
        </div>
      </div>

      <div className="overflow-hidden rounded-card border border-brand-border bg-brand-white">
        <div className="grid grid-cols-7 border-b border-brand-border bg-brand-cream/40 text-center text-xs font-medium text-brand-accent">
          {WEEKDAYS.map((d) => (
            <div key={d} className="px-1 py-2">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((day, index) => {
            if (day === null) {
              return (
                <div
                  key={`empty-${index}`}
                  className="min-h-[88px] border-b border-r border-brand-border bg-brand-mist/30"
                />
              );
            }
            const dayPosts = postsByDay.get(day) ?? [];
            return (
              <div
                key={day}
                className="min-h-[88px] border-b border-r border-brand-border p-1.5 align-top"
              >
                <p className="text-xs font-medium text-brand-navy">{day}</p>
                <ul className="mt-1 space-y-1">
                  {dayPosts.map((post) => (
                    <li key={post.id}>
                      <Link
                        href={`/users/${userId}/posts/${post.id}`}
                        className="block truncate text-[11px] text-brand-navy hover:text-brand-accent"
                        title={post.title ?? 'Post'}
                      >
                        {post.title?.trim() || 'Zonder titel'}
                      </Link>
                      <p className="text-[10px] text-brand-accent">
                        {postStatusLabel(post.status)}
                      </p>
                      {canMutate && editing === post.id ? (
                        <div className="mt-1 space-y-1">
                          <input
                            type="datetime-local"
                            value={when}
                            onChange={(e) => setWhen(e.target.value)}
                            className="w-full rounded border border-brand-border px-1 py-0.5 text-[10px]"
                          />
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() => saveReschedule(post.id)}
                              className="rounded border border-brand-navy px-1 text-[10px] text-brand-navy"
                            >
                              Opslaan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditing(null)}
                              className="text-[10px] text-brand-accent"
                            >
                              Annuleer
                            </button>
                          </div>
                        </div>
                      ) : canMutate ? (
                        <button
                          type="button"
                          className="mt-0.5 text-[10px] text-brand-accent hover:text-brand-navy"
                          onClick={() => {
                            setEditing(post.id);
                            setWhen(
                              post.scheduled_for
                                ? toLocalDateInput(post.scheduled_for)
                                : '',
                            );
                          }}
                        >
                          Verplaatsen
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}