'use client';

import Link from 'next/link';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateSupportMessageStatus } from '@/lib/support/actions';
import {
  SUPPORT_ADMIN_SETTABLE_STATUSES,
  isSupportMessageStatus,
  type SupportAdminSettableStatus,
} from '@/lib/support/types';
import {
  formatSupportDateTime,
  getSupportStatusLabel,
} from '@/lib/support/labels';
import { PriorityBadge, StatusBadge } from '@/components/support/StatusBadge';

type Ticket = {
  id: string;
  subject: string | null;
  status: string;
  priority: boolean;
  created_at: string;
};

type Props = {
  ticket: Ticket;
  canMutate: boolean;
};

export function UserSupportTicketRow({ ticket, canMutate }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function setStatus(status: SupportAdminSettableStatus) {
    startTransition(async () => {
      await updateSupportMessageStatus({
        messageId: ticket.id,
        status,
      });
      router.refresh();
    });
  }

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            href={`/app-support/${ticket.id}`}
            className="text-sm font-medium text-brand-navy hover:text-brand-accent"
          >
            {ticket.subject || 'Zonder onderwerp'}
          </Link>
          <p className="mt-1 text-xs text-brand-accent">
            {formatSupportDateTime(ticket.created_at)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PriorityBadge priority={ticket.priority} />
          {isSupportMessageStatus(ticket.status) ? (
            <StatusBadge status={ticket.status} />
          ) : (
            <span className="text-xs text-brand-accent">{ticket.status}</span>
          )}
        </div>
      </div>
      {canMutate ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {SUPPORT_ADMIN_SETTABLE_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              disabled={pending || ticket.status === status}
              onClick={() => setStatus(status)}
              className="rounded-[8px] border border-brand-border px-2 py-0.5 text-[11px] text-brand-navy hover:border-brand-accent disabled:opacity-50"
            >
              {getSupportStatusLabel(status)}
            </button>
          ))}
          <Link
            href={`/app-support/${ticket.id}`}
            className="rounded-[8px] border border-brand-navy px-2 py-0.5 text-[11px] text-brand-navy"
          >
            Ticket openen
          </Link>
        </div>
      ) : null}
    </li>
  );
}