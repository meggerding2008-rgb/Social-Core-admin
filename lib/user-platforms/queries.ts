import { createClient } from '@/lib/supabase/server';

export type SafePlatformConnectionRow = {
  id: string;
  user_id: string;
  platform: string;
  status: string | null;
  account_name: string | null;
  updated_at: string | null;
  last_error: string | null;
  connected_at: string | null;
};

const EXTENDED_SELECT =
  'id, user_id, platform, status, account_name, platform_username, organization_name, updated_at, last_error, connected_at';

const CORE_SELECT =
  'id, user_id, platform, platform_username, organization_name, updated_at, connected_at';

function mapRow(raw: Record<string, unknown>, userId: string): SafePlatformConnectionRow | null {
  if (typeof raw.id !== 'string' || typeof raw.platform !== 'string') return null;
  const accountName =
    typeof raw.account_name === 'string'
      ? raw.account_name
      : typeof raw.platform_username === 'string'
        ? raw.platform_username
        : typeof raw.organization_name === 'string'
          ? raw.organization_name
          : null;

  return {
    id: raw.id,
    user_id: typeof raw.user_id === 'string' ? raw.user_id : userId,
    platform: raw.platform,
    status: typeof raw.status === 'string' ? raw.status : null,
    account_name: accountName,
    updated_at: typeof raw.updated_at === 'string' ? raw.updated_at : null,
    last_error: typeof raw.last_error === 'string' ? raw.last_error : null,
    connected_at:
      typeof raw.connected_at === 'string' ? raw.connected_at : null,
  };
}

function isMissingColumn(message: string, code?: string): boolean {
  return (
    code === '42703' ||
    message.includes('does not exist') ||
    message.includes('account_name') ||
    message.includes('last_error') ||
    message.includes('status')
  );
}

export async function listSafePlatformConnections(
  userId: string,
): Promise<{ rows: SafePlatformConnectionRow[]; error: string | null }> {
  const supabase = await createClient();

  const extended = await supabase
    .from('platform_connections')
    .select(EXTENDED_SELECT)
    .eq('user_id', userId)
    .order('platform', { ascending: true });

  let data: Record<string, unknown>[] | null =
    (extended.data as Record<string, unknown>[] | null) ?? null;
  let error = extended.error;

  if (error && isMissingColumn(error.message, error.code)) {
    const fallback = await supabase
      .from('platform_connections')
      .select(CORE_SELECT)
      .eq('user_id', userId)
      .order('platform', { ascending: true });
    data = (fallback.data as Record<string, unknown>[] | null) ?? null;
    error = fallback.error;
  }

  if (error) {
    console.error('[user-platforms] list failed:', error.message);
    return { rows: [], error: 'Platformkoppelingen konden niet worden geladen.' };
  }

  const rows = (data ?? [])
    .map((item) => mapRow(item, userId))
    .filter((row): row is SafePlatformConnectionRow => row !== null);

  return { rows, error: null };
}