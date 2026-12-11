'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

type NavTab = {
  id: string;
  label: string;
  href: string;
};

type TabGroup = {
  label: string;
  tabs: NavTab[];
};

type Props = {
  groups: TabGroup[];
};

export function UserDetailTabs({ groups }: Props) {
  const pathname = usePathname();

  return (
    <nav className="space-y-3" aria-label="Gebruikerssecties">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-brand-accent/80">
            {group.label}
          </p>
          <div className="sc-scroll-x sc-touch-row -mx-1 mt-1.5 flex gap-1.5 px-1 pb-1">
            {group.tabs.map((tab) => {
              const active =
                tab.id === 'overview'
                  ? pathname === tab.href
                  : pathname === tab.href ||
                    pathname.startsWith(`${tab.href}/`);

              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  className={`inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-[12px] px-3.5 py-2 text-sm transition-colors duration-150 ${
                    active
                      ? 'bg-brand-navy font-medium text-white shadow-soft'
                      : 'text-brand-navy/90 hover:bg-brand-mist'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
