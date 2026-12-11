import Link from 'next/link';
import {
  ForbiddenAdminError,
  requireAdmin,
} from '@/lib/auth/require-admin';
import { canManagePosts, canViewPosts } from '@/lib/auth/permissions';
import { listAwaitingPosts } from '@/lib/queues/queries';
import { AwaitingPostsPanel } from '@/components/queues/AwaitingPostsPanel';

export const dynamic = 'force-dynamic';

export default async function AwaitingPostsQueuePage() {
  const admin = await requireAdmin();
  if (!canViewPosts(admin.profile.role)) throw new ForbiddenAdminError();

  const { rows, error } = await listAwaitingPosts();
  const canMutate = canManagePosts(admin.profile.role);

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
          Posts in afwachting
        </h1>
        <p className="mt-1 text-sm text-brand-accent">
          Status concept of goedgekeurd.
        </p>
      </div>

      {error ? (
        <div className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <AwaitingPostsPanel rows={rows} canMutate={canMutate} />
    </div>
  );
}