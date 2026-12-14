'use client';

import type { ComponentProps } from 'react';
import { ScrollRegion } from '@/components/scroll-region';
import { useL } from '@/lib/i18n';

/** A Markdown table in a box that scrolls sideways when it is too wide; reachable with Tab, named for screen readers. */
export function MdxTable(props: ComponentProps<'table'>) {
  const l = useL();
  return (
    <ScrollRegion label={l({ en: 'Table', de: 'Tabelle' })} className="prose-no-margin relative my-6 overflow-auto">
      <table {...props} />
    </ScrollRegion>
  );
}
