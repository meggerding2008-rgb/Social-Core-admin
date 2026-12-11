import { notFound } from 'next/navigation';
import {
  ForbiddenAdminError,
  requireAdmin,
} from '@/lib/auth/require-admin';
import { canManageUsers, canViewSettings } from '@/lib/auth/permissions';
import { getUserProfile } from '@/lib/users/queries';
import { UserProfileSettingsPanel } from '@/components/users/UserProfileSettingsPanel';

export const dynamic = 'force-dynamic';

export default async function UserProfileSettingsPage({
  params,
}: {
  params: { id: string };
}) {
  const admin = await requireAdmin();
  if (!canViewSettings(admin.profile.role)) throw new ForbiddenAdminError();

  const { row: user, error } = await getUserProfile(params.id);
  if (error) {
    return (
      <div className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        {error}
      </div>
    );
  }
  if (!user) notFound();

  const canMutate = canManageUsers(admin.profile.role);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-brand-navy">
          Profielinstellingen
        </h2>
        <p className="text-sm text-brand-accent">
          Profiel en onboarding voor {user.email ?? user.id}. Accountacties staan
          op het overzicht-tab.
        </p>
      </div>

      <UserProfileSettingsPanel user={user} canMutate={canMutate} />
    </div>
  );
}