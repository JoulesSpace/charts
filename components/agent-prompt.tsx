'use client';

import { type ReactNode, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from 'cn';
import { CopyButton } from '@/components/copy-button';
import { Button } from '@/components/ui/button';
import { useL } from '@/lib/i18n';
import { agentPrompt } from '@/lib/prompt';

/** Inline Markdown of one line: `code`, **bold** and links get a color, the rest stays plain. */
function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*|https?:\/\/[^\s`]*[^\s`.,;:)])/g).map((part, index) => {
    if (part.startsWith('`')) return <span key={index} className="text-chart-2">{part}</span>;
    if (part.startsWith('**')) return <span key={index} className="font-semibold text-foreground">{part}</span>;
    if (part.startsWith('http')) return <span key={index} className="text-chart-1">{part}</span>;
    return part;
  });
}

/** One line of Markdown source with light syntax colors. The text itself is not changed. */
function Line({ text }: { text: string }) {
  if (text.startsWith('#')) return <span className="font-semibold text-foreground">{text}</span>;
  if (text.startsWith('- ')) {
    return (
      <>
        <span className="text-muted-foreground/70">- </span>
        {inline(text.slice(2))}
      </>
    );
  }
  return <>{inline(text)}</>;
}

const lines = agentPrompt.split('\n');

/** The prompt for AI coding agents: Markdown with a copy button, folded until "View more" is clicked. */
export function AgentPrompt() {
  const l = useL();
  const [open, setOpen] = useState(false);

  return (
    <div className="not-prose relative overflow-hidden rounded-xl border bg-muted/50">
      <div className="absolute top-3 right-3 z-10">
        <CopyButton value={agentPrompt} label={{ en: 'Copy prompt', de: 'Prompt kopieren' }} />
      </div>
      <pre
        className={cn(
          'p-4 pt-14 font-mono sm:pt-4 text-[0.8125rem] leading-relaxed whitespace-pre-wrap text-foreground/80',
          open ? 'pb-14' : 'max-h-44 overflow-hidden',
        )}
      >
        {lines.map((text, index) => (
          <span key={index}>
            <Line text={text} />
            {'\n'}
          </span>
        ))}
      </pre>
      <div
        className={cn(
          'absolute inset-x-0 bottom-0 flex justify-center pb-3',
          // the folded prompt fades out behind the button
          !open && 'bg-linear-to-t from-background via-background/90 to-transparent pt-16',
        )}
      >
        <Button size="sm" variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ChevronDown className={cn('transition-transform', open && 'rotate-180')} />
          {open ? l({ en: 'View less', de: 'Weniger anzeigen' }) : l({ en: 'View more', de: 'Mehr anzeigen' })}
        </Button>
      </div>
    </div>
  );
}
