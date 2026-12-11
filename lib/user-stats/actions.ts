'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/require-admin';
import { canViewStatistics } from '@/lib/auth/permissions';
import { logAdminAction } from '@/lib/audit/log';
import { AppError, toSafeErrorMessage } from '@/lib/errors/safe-error';

export type ActionResult =
  | { ok: true; message?: string }
  | { ok: false; error: string };

async function tryUserAppStatisticsSync(userId: string): Promise<{
  attempted: boolean;
  ok: boolean;
  detail: string;
}> {
  const base =
    process.env.USER_APP_URL?.replace(/\/$/, '') ||
    process.env.NEXT_PUBLIC_USER_APP_URL?.replace(/\/$/, '');
  const token = process.env.ADMIN_INTERNAL_SYNC_TOKEN?.trim();

  if (!base || !token) {
    return {
      attempted: false,
      ok: false,
      detail: 'sync niet geconfigureerd (USER_APP_URL + ADMIN_INTERNAL_SYNC_TOKEN).',
    };
  }

  try {
    const res = await fetch(`${base}/api/statistics/sync`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId }),
      cache: 'no-store',
    });
    const text = await res.text();
    if (!res.ok) {
      return {
        attempted: true,
        ok: false,
        detail: `sync HTTP ${res.status}: ${text.slice(0, 120)}`,
      };
    }
    return {
      attempted: true,
      ok: true,
      detail: text.slice(0, 200) || 'OK',
    };
  } catch {
    return {
      attempted: true,
      ok: false,
      detail: 'Netwerkfout bij statistics/sync.',
    };
  }
}

export async function revalidateUserStatistics(input: {
  userId: string;
}): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    if (!canViewStatistics(admin.profile.role)) {
      throw new AppError('Geen rechten voor statistieken.');
    }

    const sync = await tryUserAppStatisticsSync(input.userId);

    await logAdminAction({
      actorId: admin.id,
      action: 'user.statistics.refresh',
      resourceType: 'users',
      resourceId: input.userId,
      metadata: { sync },
    });

    revalidatePath(`/users/${input.userId}/statistics`);

    if (sync.attempted && sync.ok) {
      return {
        ok: true,
        message: `Weergave vernieuwd. Platform-sync gestart: ${sync.detail}`,
      };
    }

    if (!sync.attempted) {
      return {
        ok: true,
        message: `Weergave vernieuwd. ${sync.detail}`,
      };
    }

    return {
      ok: true,
      message: `Weergave vernieuwd, maar sync mislukt: ${sync.detail}`,
    };
  } catch (error) {
    return {
      ok: false,
      error: toSafeErrorMessage(error, 'Vernieuwen mislukt.'),
    };
  }
}