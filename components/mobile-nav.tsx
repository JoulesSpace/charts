'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useL } from '@/lib/i18n';
import { mainNav, type NavGroup } from '@/lib/nav';
import { appName } from '@/lib/shared';

export function MobileNav({ groups }: { groups: NavGroup[] }) {
  const l = useL();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex items-center lg:hidden">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-expanded={open}
        aria-label={l({ en: 'Menu', de: 'Menü' })}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X /> : <Menu />}
      </Button>
      <Button asChild variant="ghost" size="sm" className="px-2 text-base font-semibold">
        <Link href="/">
          {/* on very narrow screens only the name of the project is left */}
          <span>
            <span className="hidden min-[420px]:inline">{appName.slice(0, appName.indexOf('/') + 1)}</span>
            {appName.slice(appName.indexOf('/') + 1)}
          </span>
        </Link>
      </Button>
      {open && (
        <div className="fixed inset-x-0 top-(--header-height) bottom-0 z-40 overflow-y-auto bg-background px-6 py-6">
          {/* every click in the menu is a navigation, so it closes */}
          <div className="flex flex-col gap-8" onClick={() => setOpen(false)}>
            <div className="flex flex-col gap-3">
              <p className="text-sm font-medium text-muted-foreground">Menu</p>
              <Link href="/" className="text-2xl font-medium">
                {l({ en: 'Home', de: 'Start' })}
              </Link>
              {mainNav.map((item) => (
                <Link key={item.url} href={item.url} className="text-2xl font-medium">
                  {l(item.title)}
                </Link>
              ))}
            </div>
            {groups.map((group) => (
              <div key={group.title.en} className="flex flex-col gap-3">
                <p className="text-sm font-medium text-muted-foreground">{l(group.title)}</p>
                {group.items.map((item) => (
                  <Link key={item.url} href={item.url} className="text-2xl font-medium">
                    {l(item.name)}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
