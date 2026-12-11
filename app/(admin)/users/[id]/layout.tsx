import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ForbiddenAdminError,
  requireAdmin,
} from '@/lib/auth/require-admin';
import { canViewUsers } from '@/lib/auth/permissions';
import { getUserProfile } from '@/lib/users/queries';
import { groupedNavTabsForUser } from '@/lib/users/tabs';
import { isUserId } from '@/lib/users/validate-id';
import { UserDetailHeader } from '@/components/users/UserDetailHeader';

export const dynamic = 'force-dynamic';

export default async function UserDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { id: string };
}) {
  const admin = await requireAdmin();
  if (!canViewUsers(admin.profile.role)) {
    throw new ForbiddenAdminError();
  }

  if (!isUserId(params.id)) {
    notFound();
  }

  const { row: user, error } = await getUserProfile(params.id);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div
          className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </div>
        <Link href="/users" className="text-sm font-medium text-brand-navy">
          ← Terug naar gebruikers
        </Link>
      </div>
    );
  }

  if (!user) notFound();

  // Resolve href strings server-side — never pass functions to Client Components
  const groups = groupedNavTabsForUser(admin.profile.role, user.id);

  return (
    <UserDetailHeader user={user} groups={groups}>
      {children}
    </UserDetailHeader>
  );
}
