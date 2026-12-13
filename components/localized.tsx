'use client';

import type { ReactNode } from 'react';
import { type Translated, useL } from '@/lib/i18n';

/** Shows the version for the visitor's language. Takes rendered content, so server components can use it. */
export function Localized(props: Translated<ReactNode>) {
  return useL()(props);
}
