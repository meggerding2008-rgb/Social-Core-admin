import Link from 'next/link';
import type { UserProfileRow } from '@/lib/users/types';
import { AccountStatusBadge } from '@/components/users/AccountStatusBadge';
import { UserDetailTabs } from '@/components/users/UserDetailTabs';

type TabGroup = {
  label: string;
  tabs: { id: string; label: string; href: string }[];
};

type Props = {
  user: UserProfileRow;
  groups: TabGroup[];
  children: React.ReactNode;
};

export function UserDetailHeader({ user, groups, children }: Props) {
  const label = user.name?.trim() || user.email || 'Gebruiker';

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <Link
          href="/users"
          className="text-sm font-medium text-brand-accent transition hover:text-brand-navy"
        >
          ← Terug naar gebruikers
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tightish text-brand-navy sm:text-2xl">
                {label}
              </h1>
              <AccountStatusBadge status={user.account_status} />
            </div>
            <p className="mt-1 break-all text-sm text-brand-accent">
              {user.email || '—'}
            </p>
            {user.company ? (
              <p className="text-xs text-brand-accent">{user.company}</p>
            ) : null}
            <p className="mt-1 hidden font-mono text-[11px] text-brand-accent/70 sm:block">
              user_id: {user.id}
            </p>
          </div>
        </div>
      </div>

      <div className="sc-surface px-2 py-2.5 sm:px-3">
        <UserDetailTabs groups={groups} />
      </div>

      {children}
    </div>
  );
}
