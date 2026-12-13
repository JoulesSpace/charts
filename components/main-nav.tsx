'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useL } from '@/lib/i18n';
import { mainNav } from '@/lib/nav';
import { appName } from '@/lib/shared';

/** The most specific main nav entry that matches the current path. */
export function useActiveNav() {
  const pathname = usePathname();
  return mainNav
    .filter((item) => pathname === item.url || pathname.startsWith(`${item.url}/`))
    .sort((a, b) => b.url.length - a.url.length)[0]?.url;
}

export function MainNav() {
  const l = useL();
  const active = useActiveNav();

  return (
    <nav className="hidden items-center lg:flex">
      <Button asChild variant="ghost" size="sm" className="mr-2 px-2.5 text-base font-semibold">
        <Link href="/">{appName}</Link>
      </Button>
      {mainNav.map((item) => (
        <Button
          key={item.url}
          asChild
          variant="ghost"
          size="sm"
          className="px-2.5 text-muted-foreground data-[active=true]:text-foreground"
        >
          <Link href={item.url} data-active={active === item.url}>
            {l(item.title)}
          </Link>
        </Button>
      ))}
    </nav>
  );
}
