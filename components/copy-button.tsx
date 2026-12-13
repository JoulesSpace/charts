'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { type Translated, useL } from '@/lib/i18n';

const defaultLabel: Translated = { en: 'Copy', de: 'Kopieren' };

export function CopyButton({ value, label = defaultLabel }: { value: string; label?: Translated }) {
  const l = useL();
  const [copied, setCopied] = useState(false);

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? l({ en: 'Copied', de: 'Kopiert' }) : l(label)}
    </Button>
  );
}
