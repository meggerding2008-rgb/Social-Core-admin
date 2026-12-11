import Link from 'next/link';
import {
  ForbiddenAdminError,
  requireAdmin,
} from '@/lib/auth/require-admin';
import { canManageUsers, canViewStatistics } from '@/lib/auth/permissions';
import { listSafePlatformConnections } from '@/lib/user-platforms/queries';
import { UserPlatformsPanel } from '@/components/users/UserPlatformsPanel';

export const dynamic = 'force-dynamic';

export default async function UserPlatformsPage({
  params,
}: {
  params: { id: string };
}) {
  const admin = await requireAdmin();
  if (!canViewStatistics(admin.profile.role)) {
    throw new ForbiddenAdminError();
  }

  const { rows, error } = await listSafePlatformConnections(params.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-brand-navy">Platformen</h2>
          <p className="text-sm text-brand-accent">
            Veilige kolommen uit `platform_connections` — geen tokens.
          </p>
        </div>
        <Link
          href={`/users/${params.id}/statistics`}
          className="text-sm font-medium text-brand-navy hover:text-brand-accent"
        >
          Statistieken →
        </Link>
      </div>

      {error ? (
        <div className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <UserPlatformsPanel
        userId={params.id}
        rows={rows}
        canDisconnect={canManageUsers(admin.profile.role)}
      />
    </div>
  );
}