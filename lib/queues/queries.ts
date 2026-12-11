import { createClient } from '@/lib/supabase/server';

export type QueueUserSummary = {
  id: string;
  name: string | null;
  email: string | null;
  company?: string | null;
};

export type FailedPostQueueRow = {
  id: string;
  user_id: string;
  title: string | null;
  status: string | null;
  scheduled_for: string | null;
  updated_at: string | null;
  users: QueueUserSummary | null;
};

export type AwaitingPostQueueRow = {
  id: string;
  user_id: string;
  title: string | null;
  status: string | null;
  scheduled_for: string | null;
  created_at: string;
  users: QueueUserSummary | null;
};

export type PaymentIssueSubscriptionRow = {
  id: string;
  user_id: string;
  tier: string | null;
  status: string | null;
  current_period_end: string | null;
  updated_at: string | null;
  users: QueueUserSummary | null;
};

export type PaymentHoldPostRow = {
  id: string;
  user_id: string;
  title: string | null;
  status: string | null;
  payment_hold_at: string | null;
  users: QueueUserSummary | null;
};

export type OpenTeamInvitationRow = {
  id: string;
  owner_user_id: string;
  email: string;
  role: string | null;
  expires_at: string | null;
  created_at: string;
  users: QueueUserSummary | null;
};

const PAYMENT_ISSUE_STATUSES = [
  'paused',
  'past_due',
  'unpaid',
  'incomplete',
  'incomplete_expired',
] as const;

const FAILED_POSTS_SELECT_EXTENDED = `
  id, user_id, title, status, scheduled_for, updated_at, created_at,
  x_publish_error, linkedin_publish_error, facebook_publish_error,
  instagram_publish_error, threads_publish_error,
  youtube_publish_error, pinterest_publish_error, tiktok_publish_error,
  users:user_id ( id, email, name, company )
`;

const FAILED_POSTS_SELECT_CORE = `
  id, user_id, title, status, scheduled_for, updated_at, created_at,
  x_publish_error, linkedin_publish_error, facebook_publish_error,
  instagram_publish_error, threads_publish_error,
  users:user_id ( id, email, name, company )
`;

const FAILED_OR_FILTER_CORE =
  'status.eq.mislukt,x_publish_error.not.is.null,linkedin_publish_error.not.is.null,facebook_publish_error.not.is.null,instagram_publish_error.not.is.null,threads_publish_error.not.is.null';

const FAILED_OR_FILTER_EXTENDED = `${FAILED_OR_FILTER_CORE},youtube_publish_error.not.is.null,pinterest_publish_error.not.is.null,tiktok_publish_error.not.is.null`;

function mapQueueUser(raw: unknown): QueueUserSummary | null {
  if (Array.isArray(raw)) return mapQueueUser(raw[0]);
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.id !== 'string') return null;
  return {
    id: row.id,
    email: typeof row.email === 'string' ? row.email : null,
    name: typeof row.name === 'string' ? row.name : null,
    company: typeof row.company === 'string' ? row.company : null,
  };
}

function isMissingColumnError(message: string, code?: string): boolean {
  return (
    code === '42703' ||
    message.includes('does not exist') ||
    message.includes('payment_hold_at') ||
    message.includes('youtube_publish_error') ||
    message.includes('pinterest_publish_error') ||
    message.includes('tiktok_publish_error')
  );
}

export async function listFailedPublications(
  limit = 100,
): Promise<{ rows: FailedPostQueueRow[]; error: string | null }> {
  const supabase = await createClient();

  const extended = await supabase
    .from('posts')
    .select(FAILED_POSTS_SELECT_EXTENDED)
    .or(FAILED_OR_FILTER_EXTENDED)
    .order('updated_at', { ascending: false })
    .limit(limit);

  let error = extended.error;
  let data: Record<string, unknown>[] | null =
  (extended.data as Record<string, unknown>[] | null) ?? null;

  if (error && isMissingColumnError(error.message, error.code)) {
    const fallback = await supabase
      .from('posts')
      .select(FAILED_POSTS_SELECT_CORE)
      .or(FAILED_OR_FILTER_CORE)
      .order('updated_at', { ascending: false })
      .limit(limit);
    data = (fallback.data as Record<string, unknown>[] | null) ?? null;
    error = fallback.error;
  }

  if (error) {
    console.error('[queues] failed publications:', error.message);
    return { rows: [], error: 'Mislukte publicaties konden niet worden geladen.' };
  }

  const rows = (data ?? [])
    .map((raw) => {
      const row = raw as Record<string, unknown>;
      if (typeof row.id !== 'string' || typeof row.user_id !== 'string') return null;
      return {
        id: row.id,
        user_id: row.user_id,
        title: typeof row.title === 'string' ? row.title : null,
        status: typeof row.status === 'string' ? row.status : null,
        scheduled_for:
          typeof row.scheduled_for === 'string' ? row.scheduled_for : null,
        updated_at: typeof row.updated_at === 'string' ? row.updated_at : null,
        users: mapQueueUser(row.users),
      } satisfies FailedPostQueueRow;
    })
    .filter((row): row is FailedPostQueueRow => row !== null);

  return { rows, error: null };
}

export async function listAwaitingPosts(
  limit = 100,
): Promise<{ rows: AwaitingPostQueueRow[]; error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('posts')
    .select(
      `
      id, user_id, title, status, scheduled_for, created_at,
      users:user_id ( id, email, name, company )
    `,
    )
    .in('status', ['concept', 'goedgekeurd'])
    .order('scheduled_for', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('[queues] awaiting posts:', error.message);
    return { rows: [], error: 'Posts in afwachting konden niet worden geladen.' };
  }

  const rows = (data ?? [])
    .map((raw) => {
      const row = raw as Record<string, unknown>;
      if (typeof row.id !== 'string' || typeof row.user_id !== 'string') return null;
      return {
        id: row.id,
        user_id: row.user_id,
        title: typeof row.title === 'string' ? row.title : null,
        status: typeof row.status === 'string' ? row.status : null,
        scheduled_for:
          typeof row.scheduled_for === 'string' ? row.scheduled_for : null,
        created_at: String(row.created_at ?? ''),
        users: mapQueueUser(row.users),
      } satisfies AwaitingPostQueueRow;
    })
    .filter((row): row is AwaitingPostQueueRow => row !== null);

  return { rows, error: null };
}

export async function listPaymentIssueSubscriptions(
  limit = 100,
): Promise<{ rows: PaymentIssueSubscriptionRow[]; error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('subscriptions')
    .select(
      `
      id, user_id, tier, status, current_period_end, updated_at,
      users:user_id ( id, email, name, company )
    `,
    )
    .in('status', [...PAYMENT_ISSUE_STATUSES])
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('[queues] payment issues:', error.message);
    return {
      rows: [],
      error: 'Abonnementen met betaalproblemen konden niet worden geladen.',
    };
  }

  const rows = (data ?? [])
    .map((raw) => {
      const row = raw as Record<string, unknown>;
      if (typeof row.id !== 'string' || typeof row.user_id !== 'string') return null;
      return {
        id: row.id,
        user_id: row.user_id,
        tier: typeof row.tier === 'string' ? row.tier : null,
        status: typeof row.status === 'string' ? row.status : null,
        current_period_end:
          typeof row.current_period_end === 'string'
            ? row.current_period_end
            : null,
        updated_at: typeof row.updated_at === 'string' ? row.updated_at : null,
        users: mapQueueUser(row.users),
      } satisfies PaymentIssueSubscriptionRow;
    })
    .filter((row): row is PaymentIssueSubscriptionRow => row !== null);

  return { rows, error: null };
}

export async function listPaymentHoldPosts(
  limit = 100,
): Promise<{ rows: PaymentHoldPostRow[]; error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('posts')
    .select(
      `
      id, user_id, title, status, payment_hold_at,
      users:user_id ( id, email, name, company )
    `,
    )
    .not('payment_hold_at', 'is', null)
    .order('payment_hold_at', { ascending: false })
    .limit(limit);

  if (error) {
    if (isMissingColumnError(error.message, error.code)) {
      return {
        rows: [],
        error: 'Kolom payment_hold_at ontbreekt — geen betalingsholds beschikbaar.',
      };
    }
    console.error('[queues] payment holds:', error.message);
    return { rows: [], error: 'Posts met betalingshold konden niet worden geladen.' };
  }

  const rows = (data ?? [])
    .map((raw) => {
      const row = raw as Record<string, unknown>;
      if (typeof row.id !== 'string' || typeof row.user_id !== 'string') return null;
      return {
        id: row.id,
        user_id: row.user_id,
        title: typeof row.title === 'string' ? row.title : null,
        status: typeof row.status === 'string' ? row.status : null,
        payment_hold_at:
          typeof row.payment_hold_at === 'string' ? row.payment_hold_at : null,
        users: mapQueueUser(row.users),
      } satisfies PaymentHoldPostRow;
    })
    .filter((row): row is PaymentHoldPostRow => row !== null);

  return { rows, error: null };
}

export async function countPaymentHoldPosts(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from('posts')
    .select('id', { count: 'exact', head: true })
    .not('payment_hold_at', 'is', null);

  if (error) {
    if (isMissingColumnError(error.message, error.code)) return 0;
    console.error('[queues] payment hold count:', error.message);
    return 0;
  }
  return count ?? 0;
}

export async function listOpenTeamInvitations(
  limit = 100,
): Promise<{ rows: OpenTeamInvitationRow[]; error: string | null }> {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from('team_invitations')
    .select(
      'id, owner_user_id, email, role, expires_at, created_at',
    )
    .is('accepted_at', null)
    .gt('expires_at', nowIso)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('[queues] team invites:', error.message);
    return {
      rows: [],
      error: 'Openstaande teamuitnodigingen konden niet worden geladen.',
    };
  }

  const rawRows = (data ?? [])
    .map((item) => {
      const row = item as Record<string, unknown>;
      if (typeof row.id !== 'string' || typeof row.email !== 'string') return null;
      const owner =
        typeof row.owner_user_id === 'string' ? row.owner_user_id : null;
      if (!owner) return null;
      return {
        id: row.id,
        owner_user_id: owner,
        email: row.email,
        role: typeof row.role === 'string' ? row.role : null,
        expires_at: typeof row.expires_at === 'string' ? row.expires_at : null,
        created_at: String(row.created_at ?? ''),
      };
    })
    .filter((row): row is Omit<OpenTeamInvitationRow, 'users'> => row !== null);

  const ownerIds = Array.from(
    new Set(rawRows.map((row) => row.owner_user_id)),
  );
  let usersById = new Map<string, QueueUserSummary>();

  if (ownerIds.length > 0) {
    const { data: userRows, error: userError } = await supabase
      .from('users')
      .select('id, email, name, company')
      .in('id', ownerIds);

    if (userError) {
      console.error('[queues] team invite owners:', userError.message);
    } else {
      usersById = new Map(
        (userRows ?? [])
          .map((item) => mapQueueUser(item))
          .filter((u): u is QueueUserSummary => u !== null)
          .map((u) => [u.id, u] as const),
      );
    }
  }

  const rows: OpenTeamInvitationRow[] = rawRows.map((row) => ({
    ...row,
    users: usersById.get(row.owner_user_id) ?? null,
  }));

  return { rows, error: null };
}

export type SchedulerDiagnostics = {
  overdueScheduled: number;
  dueNext24h: number;
  withPaymentHold: number;
};

export async function getSchedulerDiagnostics(): Promise<{
  stats: SchedulerDiagnostics;
  error: string | null;
}> {
  const supabase = await createClient();
  const now = new Date();
  const nowIso = now.toISOString();
  const next24Iso = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

  const [overdue, next24, holds] = await Promise.all([
    supabase
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'gepland')
      .not('scheduled_for', 'is', null)
      .lt('scheduled_for', nowIso),
    supabase
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'gepland')
      .gte('scheduled_for', nowIso)
      .lte('scheduled_for', next24Iso),
    supabase
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .not('payment_hold_at', 'is', null),
  ]);

  let error: string | null = null;
  if (overdue.error) {
    console.error('[queues] scheduler overdue:', overdue.error.message);
    error = 'Plannerdiagnose kon niet volledig worden geladen.';
  }
  if (next24.error) {
    console.error('[queues] scheduler 24h:', next24.error.message);
    error = error ?? 'Plannerdiagnose kon niet volledig worden geladen.';
  }
  if (
    holds.error &&
    !isMissingColumnError(holds.error.message, holds.error.code)
  ) {
    console.error('[queues] scheduler holds:', holds.error.message);
    error = error ?? 'Plannerdiagnose kon niet volledig worden geladen.';
  }

  return {
    stats: {
      overdueScheduled: overdue.count ?? 0,
      dueNext24h: next24.count ?? 0,
      withPaymentHold:
        holds.error &&
        isMissingColumnError(holds.error.message, holds.error.code)
          ? 0
          : holds.count ?? 0,
    },
    error,
  };
}