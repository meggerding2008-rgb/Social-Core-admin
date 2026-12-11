'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/require-admin';
import { canManageUsers } from '@/lib/auth/permissions';
import { logAdminAction } from '@/lib/audit/log';
import { AppError, toSafeErrorMessage } from '@/lib/errors/safe-error';
import { createClient } from '@/lib/supabase/server';

export type ActionResult =
  | { ok: true; message?: string }
  | { ok: false; error: string };

export async function disconnectPlatformConnection(input: {
  userId: string;
  connectionId: string;
}): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    if (!canManageUsers(admin.profile.role)) {
      throw new AppError('Alleen superadmins mogen koppelingen verbreken.');
    }

    const supabase = await createClient();
    const { data: before, error: beforeError } = await supabase
      .from('platform_connections')
      .select('id, user_id, platform')
      .eq('id', input.connectionId)
      .eq('user_id', input.userId)
      .maybeSingle();

    if (beforeError || !before) {
      throw new AppError('Koppeling niet gevonden voor deze gebruiker.');
    }

    const { error } = await supabase
      .from('platform_connections')
      .delete()
      .eq('id', input.connectionId)
      .eq('user_id', input.userId);

    if (error) {
      console.error('[user-platforms] disconnect failed:', error.message);
      throw new AppError(
        'Koppeling kon niet worden verwijderd. Controleer RLS-migratie platform_connections_admin_delete.',
      );
    }

    await logAdminAction({
      actorId: admin.id,
      action: 'user.platform_connection.disconnect',
      resourceType: 'platform_connections',
      resourceId: input.connectionId,
      beforeState: before,
      metadata: { userId: input.userId },
    });

    revalidatePath(`/users/${input.userId}/platforms`);
    revalidatePath(`/users/${input.userId}/statistics`);
    return { ok: true, message: 'Platformkoppeling verwijderd.' };
  } catch (error) {
    return {
      ok: false,
      error: toSafeErrorMessage(error, 'Verbreken mislukt.'),
    };
  }
}