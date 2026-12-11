import type { AdminRole } from '@/lib/auth/types';
import {
  canManageContent,
  canViewBilling,
  canViewPosts,
  canViewTeams,
} from '@/lib/auth/permissions';
import { createClient } from '@/lib/supabase/server';
import { countPaymentHoldPosts } from '@/lib/queues/queries';
import { listUsersNeedingReviews } from '@/lib/reviews/queries';
import { getPopupDashboardCounts } from '@/lib/popups/queries';
import { canReadSupport } from '@/lib/support/types';
import {
  countFailedPublications,
  countPostsAwaitingAction,
} from '@/lib/user-posts/queries';

export type DashboardCard = {
  label: string;
  value: number | string;
  href: string;
  hint?: string;
};

export type DashboardAction = {
  id: string;
  title: string;
  meta: string;
  href: string;
  urgency: 'high' | 'medium' | 'low';
};

export type DashboardActivity = {
  id: string;
  label: string;
  meta: string;
  href: string;
  at: string;
};

export type DashboardSystemItem = {
  label: string;
  value: string;
  ok: boolean | null;
};

function startOfMonthIso(): string {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
}

function formatWhen(iso: string | null | undefined): string {
  if (!iso) return 'Onbekend / geen data';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Onbekend / geen data';
  return d.toLocaleString('nl-NL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function countOrZero(
  promise: PromiseLike<{ count: number | null; error: { message: string } | null }>,
): Promise<number> {
  const { count, error } = await promise;
  if (error) {
    console.error('[dashboard] count failed:', error.message);
    return 0;
  }
  return count ?? 0;
}

async function latestFrom(
  run: () => PromiseLike<{
    data: unknown;
    error: { message: string } | null;
  }>,
  field: string,
): Promise<string | null> {
  try {
    const { data, error } = await run();
    if (error || !data || typeof data !== 'object') return null;
    const raw = (data as Record<string, unknown>)[field];
    return typeof raw === 'string' ? raw : null;
  } catch {
    return null;
  }
}

const SUPPORT_OPS_LABELS = new Set([
  'Openstaande App support',
  'Nieuwe Web supportberichten',
]);

const CONTENT_OPS_LABELS = new Set([
  'Reviews gepland',
  'Reviews te maken',
  'Openstaande pop-ups',
]);

function filterOpsCardsByRole(
  cards: DashboardCard[],
  role: AdminRole,
): DashboardCard[] {
  return cards
    .filter((card) => {
      if (!canReadSupport(role) && SUPPORT_OPS_LABELS.has(card.label)) {
        return false;
      }
      if (role === 'support' && CONTENT_OPS_LABELS.has(card.label)) {
        return false;
      }
      if (!canViewPosts(role)) {
        if (
          card.label === 'Posts die actie vragen' ||
          card.label === 'Mislukte publicaties' ||
          card.label === 'Posts met betalingshold'
        ) {
          return false;
        }
      }
      if (!canViewBilling(role) && card.label === 'Mislukte betalingen') {
        return false;
      }
      if (!canViewTeams(role) && card.label === 'Openstaande teamuitnodigingen') {
        return false;
      }
      return true;
    })
    .map((card) => {
      if (role === 'support' && card.hint && CONTENT_OPS_LABELS.has(card.label)) {
        const { hint: _hint, ...rest } = card;
        return rest;
      }
      return card;
    });
}

function filterPopupCardsByRole(
  cards: DashboardCard[],
  role: AdminRole,
): DashboardCard[] {
  if (role === 'support' || !canManageContent(role)) {
    return [];
  }
  return cards;
}

function filterActionsByRole(
  actions: DashboardAction[],
  role: AdminRole,
): DashboardAction[] {
  return actions.filter((action) => {
    if (
      !canReadSupport(role) &&
      (action.id.startsWith('app-support-') ||
        action.id.startsWith('web-support-'))
    ) {
      return false;
    }
    if (role === 'support') {
      if (
        action.id.startsWith('due-') ||
        action.id === 'overdue-scheduled-reviews' ||
        action.id === 'concepts' ||
        action.id.startsWith('popups-')
      ) {
        return false;
      }
    }
    if (!canViewPosts(role) && action.id === 'failed-pubs') return false;
    if (!canViewBilling(role) && action.id === 'failed-payments') return false;
    if (!canViewTeams(role) && action.id === 'open-invites') return false;
    if (!canViewPosts(role) && action.id === 'payment-holds') return false;
    return true;
  });
}

export async function getDashboardData(role: AdminRole): Promise<{
  userCards: DashboardCard[];
  opsCards: DashboardCard[];
  popupDetailCards: DashboardCard[];
  actions: DashboardAction[];
  activity: DashboardActivity[];
  system: DashboardSystemItem[];
}> {
  const supabase = await createClient();
  const monthStart = startOfMonthIso();
  const nowIso = new Date().toISOString();

  const [
    totalUsers,
    newUsersMonth,
    activeSubs,
    openSupport,
    newWebSupport,
    newErrors,
    plannedReviews,
    conceptReviews,
    overdueScheduledReviews,
    dueUsers,
    popupCounts,
    recentAudit,
    recentErrors,
    lastErrorAt,
    lastMetricsAt,
    lastTrendAt,
    lastPublishedPostAt,
    postsAwaiting,
    failedPubs,
    openInvites,
    failedPayments,
    paymentHolds,
  ] = await Promise.all([
    countOrZero(
      supabase.from('users').select('id', { count: 'exact', head: true }),
    ),
    countOrZero(
      supabase
        .from('users')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', monthStart),
    ),
    countOrZero(
      supabase
        .from('subscriptions')
        .select('id', { count: 'exact', head: true })
        .in('status', ['active', 'trialing']),
    ),
    countOrZero(
      supabase
        .from('support_messages')
        .select('id', { count: 'exact', head: true })
        .in('status', ['open', 'in_behandeling']),
    ),
    countOrZero(
      supabase
        .from('website_messages')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'nieuw'),
    ),
    countOrZero(
      supabase
        .from('error_reports')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'open'),
    ),
    countOrZero(
      supabase
        .from('content_reviews')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'gepland'),
    ),
    countOrZero(
      supabase
        .from('content_reviews')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'concept'),
    ),
    countOrZero(
      supabase
        .from('content_reviews')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'gepland')
        .lt('scheduled_for', nowIso),
    ),
    listUsersNeedingReviews({ soonDays: 14, limit: 12 }),
    getPopupDashboardCounts(),
    supabase
      .from('admin_audit_logs')
      .select('id, action, resource_type, resource_id, created_at, actor_id')
      .order('created_at', { ascending: false })
      .limit(15),
    supabase
      .from('error_reports')
      .select('id, message, severity, status, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    latestFrom(async () => {
      const supabase = await createClient();
      return supabase
        .from('error_reports')
        .select('created_at')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
    }, 'created_at'),
    latestFrom(async () => {
      const supabase = await createClient();
      return supabase
        .from('social_account_metrics')
        .select('updated_at')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
    }, 'updated_at'),
    latestFrom(async () => {
      const supabase = await createClient();
      return supabase
        .from('trend_items')
        .select('updated_at')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
    }, 'updated_at'),
    latestFrom(async () => {
      const supabase = await createClient();
      return supabase
        .from('posts')
        .select('published_at')
        .not('published_at', 'is', null)
        .order('published_at', { ascending: false })
        .limit(1)
        .maybeSingle();
    }, 'published_at'),
    countPostsAwaitingAction(),
    countFailedPublications(),
    countOrZero(
      supabase
        .from('team_invitations')
        .select('id', { count: 'exact', head: true })
        .is('accepted_at', null)
        .gt('expires_at', nowIso),
    ),
    countOrZero(
      supabase
        .from('subscriptions')
        .select('id', { count: 'exact', head: true })
        .in('status', [
          'paused',
          'past_due',
          'unpaid',
          'incomplete',
          'incomplete_expired',
        ]),
    ),
    countPaymentHoldPosts(),
  ]);

  const userCards: DashboardCard[] = [
    { label: 'Totaal gebruikers', value: totalUsers, href: '/users' },
    {
      label: 'Nieuwe gebruikers deze maand',
      value: newUsersMonth,
      href: '/users',
    },
    {
      label: 'Actieve abonnementen',
      value: activeSubs,
      href: '/users?plan=all',
    },
  ];

  const reviewsToMake = dueUsers.filter((u) => u.overdue).length;

  const opsCardsRaw: DashboardCard[] = [
    {
      label: 'Nieuwe gebruikers (maand)',
      value: newUsersMonth,
      href: '/users',
    },
    {
      label: 'Actieve abonnementen',
      value: activeSubs,
      href: '/users',
    },
    {
      label: 'Openstaande App support',
      value: openSupport,
      href: '/app-support?status=open',
    },
    {
      label: 'Nieuwe Web supportberichten',
      value: newWebSupport,
      href: '/web-support?status=nieuw',
    },
    {
      label: 'Nieuwe fouten',
      value: newErrors,
      href: '/errors?status=open',
    },
    {
      label: 'Posts die actie vragen',
      value: postsAwaiting,
      href: '/queues/awaiting-posts',
      hint: 'concept of goedgekeurd',
    },
    {
      label: 'Mislukte publicaties',
      value: failedPubs,
      href: '/queues/failed-posts',
    },
    {
      label: 'Reviews gepland',
      value: plannedReviews,
      href: '/reviews?status=gepland',
    },
    {
      label: 'Reviews te maken',
      value: reviewsToMake,
      href: '/reviews',
      hint: `${dueUsers.length} overdue of binnen 14 dagen`,
    },
    {
      label: 'Openstaande teamuitnodigingen',
      value: openInvites,
      href: '/queues/team-invites',
    },
    {
      label: 'Mislukte betalingen',
      value: failedPayments,
      href: '/queues/payment-issues',
      hint: 'paused / past_due / unpaid / incomplete',
    },
    {
      label: 'Posts met betalingshold',
      value: paymentHolds,
      href: '/queues/payment-holds',
      hint: paymentHolds > 0 ? 'Gepauzeerd door betaling' : undefined,
    },
    {
      label: 'Openstaande pop-ups',
      value: popupCounts.open,
      href: '/popups',
      hint: `${popupCounts.active} actief · ${popupCounts.planned} gepland`,
    },
  ];

  const opsCards = filterOpsCardsByRole(opsCardsRaw, role);

  const popupDetailCardsRaw: DashboardCard[] = [
    {
      label: 'Actieve pop-ups',
      value: popupCounts.active,
      href: '/popups?status=actief',
    },
    {
      label: 'Geplande pop-ups',
      value: popupCounts.planned,
      href: '/popups?status=gepland',
    },
    {
      label: 'Pop-ups zonder einddatum',
      value: popupCounts.noEndDate,
      href: '/popups',
    },
    {
      label: 'Feedbackreacties',
      value: popupCounts.feedbackResponses,
      href: '/popups?type=feedback',
    },
  ];

  const popupDetailCards = filterPopupCardsByRole(popupDetailCardsRaw, role);

  const actionsRaw: DashboardAction[] = [];

  const { data: supportRows } = await supabase
    .from('support_messages')
    .select('id, subject, status, created_at')
    .in('status', ['open', 'in_behandeling'])
    .order('created_at', { ascending: true })
    .limit(5);

  for (const row of supportRows ?? []) {
    const r = row as {
      id: string;
      subject?: string | null;
      status: string;
    };
    actionsRaw.push({
      id: `app-support-${r.id}`,
      title: r.subject?.trim() || 'Open App supportvraag',
      meta: `App support · ${r.status}`,
      href: `/app-support/${r.id}`,
      urgency: 'high',
    });
  }

  const { data: webRows } = await supabase
    .from('website_messages')
    .select('id, subject, sender_name, status, created_at')
    .eq('status', 'nieuw')
    .order('created_at', { ascending: true })
    .limit(5);

  for (const row of webRows ?? []) {
    const r = row as {
      id: string;
      subject?: string | null;
      sender_name?: string;
      status: string;
    };
    actionsRaw.push({
      id: `web-support-${r.id}`,
      title: r.subject?.trim() || 'Nieuw websitebericht',
      meta: `Web support · ${r.sender_name || 'onbekend'}`,
      href: `/web-support/${r.id}`,
      urgency: 'high',
    });
  }

  if (failedPubs > 0) {
    actionsRaw.push({
      id: 'failed-pubs',
      title: `${failedPubs} post(s) met publicatiefout`,
      meta: 'Wachtrij mislukte publicaties',
      href: '/queues/failed-posts',
      urgency: 'high',
    });
  }

  if (failedPayments > 0) {
    actionsRaw.push({
      id: 'failed-payments',
      title: `${failedPayments} abonnement(en) met betaalprobleem`,
      meta: 'paused / past_due / unpaid / incomplete',
      href: '/queues/payment-issues',
      urgency: 'high',
    });
  }

  if (openInvites > 0) {
    actionsRaw.push({
      id: 'open-invites',
      title: `${openInvites} openstaande teamuitnodiging(en)`,
      meta: 'Nog niet geaccepteerd',
      href: '/queues/team-invites',
      urgency: 'medium',
    });
  }

  if (paymentHolds > 0) {
    actionsRaw.push({
      id: 'payment-holds',
      title: `${paymentHolds} post(s) met betalingshold`,
      meta: 'Gepauzeerd tot betaling is opgelost',
      href: '/queues/payment-holds',
      urgency: 'high',
    });
  }

  for (const err of recentErrors.data ?? []) {
    const r = err as {
      id: string;
      message: string;
      severity: string;
      status: string;
    };
    if (r.status !== 'open' && r.severity !== 'critical') continue;
    actionsRaw.push({
      id: `error-${r.id}`,
      title: r.message.slice(0, 80),
      meta: `Fout · ${r.severity}`,
      href: `/errors/${r.id}`,
      urgency: r.severity === 'critical' ? 'high' : 'medium',
    });
  }

  for (const u of dueUsers.slice(0, 6)) {
    actionsRaw.push({
      id: `due-${u.userId}`,
      title: `Review voor ${u.label}`,
      meta: `${u.frequencyLabel} · ${u.overdue ? 'achterstallig' : 'binnenkort'}`,
      href: `/reviews/new?userId=${u.userId}`,
      urgency: u.overdue ? 'high' : 'medium',
    });
  }

  if (overdueScheduledReviews > 0) {
    actionsRaw.push({
      id: 'overdue-scheduled-reviews',
      title: `${overdueScheduledReviews} geplande review(s) met verstreken verzenddatum`,
      meta: 'Status nog gepland',
      href: '/reviews?status=gepland',
      urgency: 'high',
    });
  }

  if (conceptReviews > 0) {
    actionsRaw.push({
      id: 'concepts',
      title: `${conceptReviews} contentreview(s) als concept`,
      meta: 'Nog niet gepland of verzonden',
      href: '/reviews?status=concept',
      urgency: 'low',
    });
  }

  if (popupCounts.planned > 0) {
    actionsRaw.push({
      id: 'popups-planned',
      title: `${popupCounts.planned} pop-up(s) gepland`,
      meta: 'Controleer startdatum en doelgroep',
      href: '/popups?status=gepland',
      urgency: 'medium',
    });
  }

  if (popupCounts.noEndDate > 0) {
    actionsRaw.push({
      id: 'popups-no-end',
      title: `${popupCounts.noEndDate} pop-up(s) zonder einddatum`,
      meta: 'Overweeg een einddatum in te stellen',
      href: '/popups',
      urgency: 'low',
    });
  }

  const actions = filterActionsByRole(actionsRaw, role);

  const activity: DashboardActivity[] = [];
  for (const log of recentAudit.data ?? []) {
    const row = log as {
      id: string;
      action: string;
      resource_type: string;
      resource_id: string | null;
      created_at: string;
    };
    activity.push({
      id: row.id,
      label: auditLabel(row.action),
      meta: `${row.resource_type}${row.resource_id ? ` · ${row.resource_id.slice(0, 8)}` : ''}`,
      href: activityHref(row.action, row.resource_type, row.resource_id),
      at: row.created_at,
    });
  }

  const system: DashboardSystemItem[] = [
    {
      label: 'Laatste foutmelding',
      value: formatWhen(lastErrorAt),
      ok: lastErrorAt ? true : null,
    },
    {
      label: 'Laatste statistiek-sync (social_account_metrics)',
      value: formatWhen(lastMetricsAt),
      ok: lastMetricsAt ? ageOk(lastMetricsAt, 48) : null,
    },
    {
      label: 'Laatste trends-sync (trend_items)',
      value: formatWhen(lastTrendAt),
      ok: lastTrendAt ? ageOk(lastTrendAt, 48) : null,
    },
    {
      label: 'Laatste gepubliceerde post',
      value: formatWhen(lastPublishedPostAt),
      ok: lastPublishedPostAt ? true : null,
    },
    {
      label: 'Open fouten',
      value: String(newErrors),
      ok: newErrors === 0,
    },
  ];

  return {
    userCards,
    opsCards,
    popupDetailCards,
    actions,
    activity,
    system,
  };
}

function ageOk(iso: string, maxHours: number): boolean {
  const age = Date.now() - new Date(iso).getTime();
  return age <= maxHours * 60 * 60 * 1000;
}

function auditLabel(action: string): string {
  if (action.includes('user') && action.includes('create')) {
    return 'Nieuwe gebruiker (audit)';
  }
  if (action.startsWith('support') || action.startsWith('web_support')) {
    return action.includes('web') ? 'Web supportactie' : 'Supportactie';
  }
  if (action.includes('error_report')) return 'Foutmelding bijgewerkt';
  if (action.includes('content_review') && action.includes('create')) {
    return 'Review aangemaakt';
  }
  if (action.includes('content_review') && action.includes('status')) {
    return 'Reviewstatus gewijzigd';
  }
  if (action.includes('content_review')) return 'Review bijgewerkt';
  if (action.includes('popup')) return 'Pop-upactie';
  if (action.includes('broadcast')) return 'Broadcastactie';
  if (action.includes('admin')) return 'Adminwijziging';
  return action;
}

function activityHref(
  action: string,
  resourceType: string,
  resourceId: string | null,
): string {
  if (!resourceId) {
    if (resourceType.includes('website_message')) return '/web-support';
    if (resourceType.includes('support')) return '/app-support';
    if (resourceType.includes('error')) return '/errors';
    if (resourceType.includes('review')) return '/reviews';
    if (resourceType.includes('popup')) return '/popups';
    if (resourceType.includes('admin')) return '/admins';
    return '/audit';
  }
  if (resourceType.includes('website_message')) {
    return `/web-support/${resourceId}`;
  }
  if (resourceType.includes('support')) return `/app-support/${resourceId}`;
  if (resourceType.includes('error')) return `/errors/${resourceId}`;
  if (resourceType.includes('content_review') || resourceType.includes('review')) {
    return `/reviews/${resourceId}`;
  }
  if (resourceType.includes('popup')) return `/popups/${resourceId}`;
  if (resourceType.includes('admin')) return `/admins/${resourceId}`;
  if (resourceType.includes('user') || action.includes('user')) {
    return `/users/${resourceId}`;
  }
  return '/audit';
}
