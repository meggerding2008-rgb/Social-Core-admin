import Image from 'next/image';
import { SignOutButton } from '@/components/auth/SignOutButton';
import { AdminNav, type NavEntry } from '@/components/layout/AdminNav';
import { AdminUserSearch } from '@/components/users/AdminUserSearch';
import {
  canViewBilling,
  canViewPosts,
  canViewTeams,
  canViewUsers,
} from '@/lib/auth/permissions';
import type { AdminUser } from '@/lib/auth/types';
import { canReadCms } from '@/lib/content/types';
import { getSupportBadgeCounts } from '@/lib/nav/badges';
import { canReadSupport } from '@/lib/support/types';

type Props = {
  admin: AdminUser;
  children: React.ReactNode;
};

export async function AdminShell({ admin, children }: Props) {
  const role = admin.profile.role;
  const showSupport = canReadSupport(role);
  const showUserSearch = canViewUsers(role);
  const showCms = canReadCms(role);
  const showQueues =
    canViewPosts(role) || canViewBilling(role) || canViewTeams(role);
  const badges = showSupport
    ? await getSupportBadgeCounts(role)
    : { appSupport: 0, webSupport: 0 };

  const entries: NavEntry[] = [
    { type: 'link', href: '/dashboard', label: 'Dashboard' },
  ];

  if (showSupport) {
    entries.push(
      {
        type: 'link',
        href: '/app-support',
        label: 'App support',
        badge: badges.appSupport,
      },
      {
        type: 'link',
        href: '/web-support',
        label: 'Web support',
        badge: badges.webSupport,
      },
    );
  }

  entries.push({ type: 'link', href: '/reviews', label: 'Reviews' });

  if (showQueues) {
    entries.push({ type: 'link', href: '/queues', label: 'Wachtrijen' });
  }

  if (showCms) {
    entries.push({ type: 'link', href: '/content', label: 'Content' });
  }

  entries.push({ type: 'link', href: '/errors', label: 'Fouten' });

  const accountsChildren: { href: string; label: string }[] = [
    { href: '/users', label: 'Gebruikers' },
  ];
  if (role === 'superadmin') {
    accountsChildren.push({ href: '/admins', label: 'Admins' });
  }

  entries.push(
    {
      type: 'group',
      label: 'Accounts & Toegang',
      children: accountsChildren,
    },
    {
      type: 'group',
      label: 'Systeembeheer',
      children: [
        { href: '/popups', label: 'Pop-ups' },
        { href: '/audit', label: 'Audit' },
      ],
    },
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="border-b border-white/10 bg-brand-navy text-brand-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r lg:border-brand-navy/40">
        <div className="px-5 pb-3 pt-5 lg:pb-4 lg:pt-7">
          <Image
            src="/logo-social-core.png"
            alt="Social Core"
            width={160}
            height={36}
            className="h-8 w-auto brightness-0 invert"
            priority
          />
          <p className="mt-2.5 text-[13px] font-medium tracking-wide text-white/70">
            Admin Social Core
          </p>
        </div>
        <div className="min-h-0 flex-1 pb-safe lg:overflow-y-auto">
          <AdminNav entries={entries} />
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-brand-border/80 bg-brand-white/90 px-4 py-3 shadow-header backdrop-blur-md sm:px-5 sm:py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tightish text-brand-navy">
                {admin.fullName}
              </p>
              <p className="mt-0.5 text-xs text-brand-accent">
                <span className="capitalize">{admin.profile.role}</span>
                <span className="hidden sm:inline">
                  {admin.platformRoleClaim
                    ? ` · JWT: ${admin.platformRoleClaim}`
                    : ' · JWT-claim ontbreekt (opnieuw inloggen)'}
                </span>
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end sm:gap-3">
              {showUserSearch ? <AdminUserSearch /> : null}
              <SignOutButton />
            </div>
          </div>
        </header>
        <main className="flex-1 px-4 py-5 pb-safe sm:px-5 sm:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
