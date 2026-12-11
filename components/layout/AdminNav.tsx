'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export type NavLinkItem = {
  type: 'link';
  href: string;
  label: string;
  badge?: number;
};

export type NavGroupItem = {
  type: 'group';
  label: string;
  children: { href: string; label: string }[];
};

export type NavEntry = NavLinkItem | NavGroupItem;

type Props = {
  entries: NavEntry[];
};

function NavBadge({ count }: { count: number }) {
  return (
    <span
      className="ml-2 inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-white/18 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-white"
      aria-label={`${count} meldingen`}
    >
      {count}
    </span>
  );
}

function linkClass(active: boolean) {
  return `flex min-h-[44px] items-center justify-between gap-2 whitespace-nowrap rounded-[12px] px-3.5 py-2.5 text-sm transition-colors duration-150 lg:min-h-0 lg:py-2 ${
    active
      ? 'bg-white/15 font-medium text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
      : 'text-white/88 hover:bg-white/10'
  }`;
}

export function AdminNav({ entries }: Props) {
  const pathname = usePathname();

  return (
    <nav
      className="sc-scroll-x sc-touch-row flex gap-1.5 px-3 pb-4 lg:flex-col lg:overflow-visible lg:pb-6"
      aria-label="Hoofdnavigatie"
    >
      {entries.map((entry) => {
        if (entry.type === 'link') {
          const active =
            pathname === entry.href || pathname.startsWith(`${entry.href}/`);
          return (
            <Link
              key={entry.href}
              href={entry.href}
              className={linkClass(active)}
              aria-current={active ? 'page' : undefined}
            >
              <span>{entry.label}</span>
              {typeof entry.badge === 'number' ? (
                <NavBadge count={entry.badge} />
              ) : null}
            </Link>
          );
        }

        return (
          <div
            key={entry.label}
            className="mt-0 min-w-[10.5rem] shrink-0 lg:mt-5 lg:min-w-0"
          >
            <p className="px-3.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-white/45">
              {entry.label}
            </p>
            <div className="flex gap-1.5 lg:flex-col">
              {entry.children.map((child) => {
                const active =
                  pathname === child.href ||
                  pathname.startsWith(`${child.href}/`);
                return (
                  <Link
                    key={child.href}
                    href={child.href}
                    className={linkClass(active)}
                    aria-current={active ? 'page' : undefined}
                  >
                    {child.label}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
