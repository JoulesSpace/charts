'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NavIcon } from '@/components/nav-icon';
import { useL } from '@/lib/i18n';
import type { NavGroup } from '@/lib/nav';

export function DocsSidebar({ groups }: { groups: NavGroup[] }) {
  const l = useL();
  const pathname = usePathname();

  return (
    <aside className="sticky top-(--header-height) z-30 hidden h-[calc(100svh-var(--header-height))] w-(--sidebar-width) shrink-0 overflow-y-auto py-8 pr-4 lg:block">
      <nav className="flex flex-col gap-6">
        {groups.map((group) => (
          <div key={group.title.en} className="flex flex-col gap-0.5">
            <p className="flex h-8 items-center px-2 text-xs font-medium text-muted-foreground">
              {l(group.title)}
            </p>
            {group.items.map((item) => (
              <Link
                key={item.url}
                href={item.url}
                data-active={pathname === item.url}
                className="flex h-[30px] w-fit items-center gap-2 rounded-md border border-transparent px-2 text-[0.8rem] font-medium hover:bg-accent data-[active=true]:border-accent data-[active=true]:bg-accent"
              >
                <NavIcon url={item.url} className="size-3.5 text-muted-foreground" />
                {l(item.name)}
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}
