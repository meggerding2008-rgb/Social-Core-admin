import Link from 'next/link';
import {
  ForbiddenAdminError,
  requireAdmin,
} from '@/lib/auth/require-admin';
import { canManagePosts, canViewPosts } from '@/lib/auth/permissions';
import { listPaymentHoldPosts } from '@/lib/queues/queries';
import { PaymentHoldsQueuePanel } from '@/components/queues/PaymentHoldsQueuePanel';

export const dynamic = 'force-dynamic';

export default async function PaymentHoldsQueuePage() {
  const admin = await requireAdmin();
  if (!canViewPosts(admin.profile.role)) throw new ForbiddenAdminError();

  const { rows, error } = await listPaymentHoldPosts();

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <Link
          href="/queues"
          className="text-xs font-medium text-brand-accent hover:text-brand-navy"
        >
          ← Wachtrijen
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-brand-navy">
          Betalingsholds op posts
        </h1>
        <p className="mt-1 text-sm text-brand-accent">
          Posts met `payment_hold_at`. Hold wissen hervat planning lokaal; 
          abonnementstoegang herstelt uitsluitend via de Stripe-webhook.
        </p>
      </div>

      {error ? (
        <div className="rounded-card border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {error}
        </div>
      ) : null}

      <PaymentHoldsQueuePanel
        rows={rows}
        canMutate={canManagePosts(admin.profile.role)}
      />
    </div>
  );
}
