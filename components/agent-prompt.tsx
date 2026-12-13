import { CopyButton } from '@/components/copy-button';
import { agentPrompt } from '@/lib/prompt';

/** The prompt for AI coding agents, with a copy button. */
export function AgentPrompt() {
  return (
    <div className="not-prose relative">
      <div className="absolute top-3 right-3">
        <CopyButton value={agentPrompt} label={{ en: 'Copy prompt', de: 'Prompt kopieren' }} />
      </div>
      <pre className="overflow-x-auto rounded-xl border bg-muted/50 p-4 pt-14 text-sm leading-relaxed whitespace-pre-wrap">
        {agentPrompt}
      </pre>
    </div>
  );
}
