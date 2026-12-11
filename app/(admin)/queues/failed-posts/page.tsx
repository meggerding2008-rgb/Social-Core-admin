import Link from 'next/link';
import {
  ForbiddenAdminError,
  requireAdmin,
} from '@/lib/auth/require-admin';
import { canImpersonate, canManagePosts, canViewPosts } from '@/lib/auth/permissions';
import { listFailedPublications } from '@/lib/queues/queries';
import { FailedPostsQueuePanel } from '@/components/queues/FailedPostsQueuePanel';

export const dynamic = 'force-dynamic';

export default async function FailedPostsQueuePage() {
  const admin = await requireAdmin();
  if (!canViewPosts(admin.profile.role)) throw new ForbiddenAdminError();

  const { rows, error } = await listFailedPublications();
  const canMutate = canManagePosts(admin.profile.role);
  const showImpersonate = canImpersonate(admin.profile.role);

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
          Mislukte publicaties
        </h1>
        <p className="mt-1 text-sm text-brand-accent">
          Posts met publicatiefout of status mislukt.
        </p>
      </div>

      {error ? (
        <div className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <FailedPostsQueuePanel
        rows={rows}
        canMutate={canMutate}
        canImpersonate={showImpersonate}
      />
    </div>
  );
}