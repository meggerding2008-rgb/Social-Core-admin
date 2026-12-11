import Link from 'next/link';
import {
  ForbiddenAdminError,
  requireAdmin,
} from '@/lib/auth/require-admin';
import {
  canManagePosts,
  canViewBilling,
  canViewPosts,
  canViewTeams,
} from '@/lib/auth/permissions';

export const dynamic = 'force-dynamic';

export default async function QueuesHubPage() {
  const admin = await requireAdmin();
  const role = admin.profile.role;
  const showPosts = canViewPosts(role);
  const showBilling = canViewBilling(role);
  const showTeams = canViewTeams(role);

  if (!showPosts && !showBilling && !showTeams) {
    throw new ForbiddenAdminError();
  }

  const cards: { href: string; title: string; description: string }[] = [];

  if (showPosts) {
    cards.push(
      {
        href: '/queues/failed-posts',
        title: 'Mislukte publicaties',
        description: 'Posts met status mislukt of platformfouten.',
      },
      {
        href: '/queues/awaiting-posts',
        title: 'Posts in afwachting',
        description: 'Concept of goedgekeurd — wachten op actie.',
      },
      {
        href: '/queues/payment-holds',
        title: 'Betalingsholds op posts',
        description: 'Gepauzeerde posts door betalingsproblemen.',
      },
    );
    if (canManagePosts(role)) {
      cards.push({
        href: '/queues/scheduler',
        title: 'Plannerdiagnose',
        description: 'Geplande posts (verstreken / 24u) en betalingsholds.',
      });
    }
  }

  if (showBilling) {
    cards.push({
      href: '/queues/payment-issues',
      title: 'Betaalproblemen',
      description: 'Abonnementen paused, past_due, unpaid of incomplete.',
    });
  }

  if (showTeams) {
    cards.push({
      href: '/queues/team-invites',
      title: 'Openstaande teamuitnodigingen',
      description: 'Nog niet geaccepteerd en niet verlopen.',
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-brand-navy">Wachtrijen</h1>
        <p className="mt-1 text-sm text-brand-accent">
          Globale werklijsten — open een wachtrij om items af te handelen.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="rounded-card border border-brand-border bg-brand-white p-5 transition hover:border-brand-accent"
          >
            <p className="text-sm font-semibold text-brand-navy">{card.title}</p>
            <p className="mt-2 text-sm text-brand-accent">{card.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}