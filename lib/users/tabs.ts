import type { AdminRole } from '@/lib/auth/types';
import {
  canViewBilling,
  canViewCompetitors,
  canViewLibrary,
  canViewPosts,
  canViewReviews,
  canViewSettings,
  canViewStatistics,
  canViewSupport,
  canViewTeams,
  canViewTrends,
  canViewUsage,
  canViewUsers,
  canViewAudit,
} from '@/lib/auth/permissions';

export type UserDetailTabId =
  | 'overview'
  | 'posts'
  | 'calendar'
  | 'statistics'
  | 'platforms'
  | 'trends'
  | 'competitors'
  | 'billing'
  | 'usage'
  | 'library'
  | 'system-settings'
  | 'profile-settings'
  | 'team'
  | 'support'
  | 'reviews'
  | 'activity';

export type UserDetailTab = {
  id: UserDetailTabId;
  label: string;
  href: (userId: string) => string;
  canView: (role: AdminRole) => boolean;
};

/** Safe props for Client Components (no functions). */
export type UserDetailNavTab = {
  id: UserDetailTabId;
  label: string;
  href: string;
};

export type UserDetailTabGroup = {
  label: string;
  tabIds: UserDetailTabId[];
};

export const USER_DETAIL_TAB_GROUPS: UserDetailTabGroup[] = [
  {
    label: 'Ops',
    tabIds: [
      'overview',
      'posts',
      'calendar',
      'support',
      'reviews',
      'activity',
    ],
  },
  {
    label: 'Groei',
    tabIds: [
      'statistics',
      'platforms',
      'trends',
      'competitors',
      'library',
    ],
  },
  {
    label: 'Account',
    tabIds: [
      'billing',
      'usage',
      'team',
      'system-settings',
      'profile-settings',
    ],
  },
];

export const USER_DETAIL_TABS: UserDetailTab[] = [
  {
    id: 'overview',
    label: 'Overzicht',
    href: (id) => `/users/${id}`,
    canView: canViewUsers,
  },
  {
    id: 'posts',
    label: 'Posts',
    href: (id) => `/users/${id}/posts`,
    canView: canViewPosts,
  },
  {
    id: 'calendar',
    label: 'Kalender',
    href: (id) => `/users/${id}/calendar`,
    canView: canViewPosts,
  },
  {
    id: 'support',
    label: 'Support',
    href: (id) => `/users/${id}/support`,
    canView: canViewSupport,
  },
  {
    id: 'reviews',
    label: 'Reviews',
    href: (id) => `/users/${id}/reviews`,
    canView: canViewReviews,
  },
  {
    id: 'activity',
    label: 'Audit',
    href: (id) => `/users/${id}/activity`,
    canView: canViewAudit,
  },
  {
    id: 'statistics',
    label: 'Statistieken',
    href: (id) => `/users/${id}/statistics`,
    canView: canViewStatistics,
  },
  {
    id: 'platforms',
    label: 'Platformen',
    href: (id) => `/users/${id}/platforms`,
    canView: canViewStatistics,
  },
  {
    id: 'trends',
    label: 'Trends',
    href: (id) => `/users/${id}/trends`,
    canView: canViewTrends,
  },
  {
    id: 'competitors',
    label: 'Concurrenten',
    href: (id) => `/users/${id}/competitors`,
    canView: canViewCompetitors,
  },
  {
    id: 'library',
    label: 'Bibliotheek',
    href: (id) => `/users/${id}/library`,
    canView: canViewLibrary,
  },
  {
    id: 'billing',
    label: 'Betalingen',
    href: (id) => `/users/${id}/billing`,
    canView: canViewBilling,
  },
  {
    id: 'usage',
    label: 'Verbruik',
    href: (id) => `/users/${id}/usage`,
    canView: canViewUsage,
  },
  {
    id: 'team',
    label: 'Team',
    href: (id) => `/users/${id}/team`,
    canView: canViewTeams,
  },
  {
    id: 'system-settings',
    label: 'Systeeminstellingen',
    href: (id) => `/users/${id}/system-settings`,
    canView: canViewSettings,
  },
  {
    id: 'profile-settings',
    label: 'Profielinstellingen',
    href: (id) => `/users/${id}/profile-settings`,
    canView: canViewSettings,
  },
];

export function tabsForRole(role: AdminRole): UserDetailTab[] {
  return USER_DETAIL_TABS.filter((tab) => tab.canView(role));
}

export function navTabsForUser(
  role: AdminRole,
  userId: string,
): UserDetailNavTab[] {
  return tabsForRole(role).map((tab) => ({
    id: tab.id,
    label: tab.label,
    href: tab.href(userId),
  }));
}

export function groupedNavTabsForUser(
  role: AdminRole,
  userId: string,
): { label: string; tabs: UserDetailNavTab[] }[] {
  const allowed = new Set(tabsForRole(role).map((t) => t.id));
  const byId = new Map(
    USER_DETAIL_TABS.map((t) => [
      t.id,
      { id: t.id, label: t.label, href: t.href(userId) },
    ]),
  );

  return USER_DETAIL_TAB_GROUPS.map((group) => ({
    label: group.label,
    tabs: group.tabIds
      .filter((id) => allowed.has(id))
      .map((id) => byId.get(id)!)
      .filter(Boolean),
  })).filter((g) => g.tabs.length > 0);
}