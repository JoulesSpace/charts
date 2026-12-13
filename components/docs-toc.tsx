'use client';

import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { type Translated, useL } from '@/lib/i18n';

export type TocItem = { title: ReactNode; url: string; depth: number };

function useActiveItem(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: '0% 0% -80% 0%' },
    );
    for (const id of ids) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [ids]);

  return active;
}

export function DocsToc(props: { toc: Translated<TocItem[]> }) {
  const l = useL();
  const toc = l(props.toc);
  const ids = useMemo(() => toc.map((item) => item.url.replace('#', '')), [toc]);
  const active = useActiveItem(ids);

  if (toc.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 text-sm">
      <p className="h-6 text-xs font-medium text-muted-foreground">
        {l({ en: 'On This Page', de: 'Auf dieser Seite' })}
      </p>
      {toc.map((item) => (
        <a
          key={item.url}
          href={item.url}
          data-active={item.url === `#${active}`}
          data-depth={item.depth}
          className="text-[0.8rem] text-muted-foreground transition-colors hover:text-foreground data-[active=true]:font-medium data-[active=true]:text-foreground data-[depth=3]:pl-4 data-[depth=4]:pl-6"
        >
          {item.title}
        </a>
      ))}
    </div>
  );
}
