import Link from 'next/link';
import {
  ForbiddenAdminError,
  requireAdmin,
} from '@/lib/auth/require-admin';
import { canManagePosts, canViewPosts } from '@/lib/auth/permissions';
import { listScheduledPostsForUser } from '@/lib/user-posts/queries';
import { UserCalendarPanel } from '@/components/users/UserCalendarPanel';

export const dynamic = 'force-dynamic';

function currentMonthParam(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export default async function UserCalendarPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { month?: string };
}) {
  const admin = await requireAdmin();
  if (!canViewPosts(admin.profile.role)) throw new ForbiddenAdminError();

  const month = searchParams.month ?? currentMonthParam();
  const { rows, error } = await listScheduledPostsForUser(params.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-brand-navy">Kalender</h2>
          <p className="text-sm text-brand-accent">
            Maandoverzicht van geplande posts. Klik een titel voor details.
          </p>
        </div>
        <Link
          href={`/users/${params.id}/posts`}
          className="text-sm font-medium text-brand-navy hover:text-brand-accent"
        >
          Alle posts →
        </Link>
      </div>

      {error ? (
        <div className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <UserCalendarPanel
        userId={params.id}
        rows={rows}
        month={month}
        canMutate={canManagePosts(admin.profile.role)}
      />
    </div>
  );
}