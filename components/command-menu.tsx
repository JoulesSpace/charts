'use client';

import { type ComponentProps, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStaticSearch } from 'fumadocs-core/search/client';
import { ArrowRight, CornerDownLeft, Hash, Text } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useL, useLanguage } from '@/lib/i18n';
import type { NavGroup } from '@/lib/nav';
import { basePath } from '@/lib/shared';
import { cn } from '@/lib/utils';

const resultIcons = { page: ArrowRight, heading: Hash, text: Text };
const groupClass =
  'p-0! **:[[cmdk-group-heading]]:scroll-mt-16 **:[[cmdk-group-heading]]:p-3! **:[[cmdk-group-heading]]:pb-1!';

function MenuItem({ className, ...props }: ComponentProps<typeof CommandItem>) {
  return (
    <CommandItem
      className={cn(
        'h-9 rounded-md border border-transparent px-3! font-medium data-[selected=true]:border-input data-[selected=true]:bg-input/50',
        className,
      )}
      {...props}
    />
  );
}

/** Search field in the header and the search dialog (Ctrl+K or Cmd+K), as on ui.shadcn.com. */
export function CommandMenu({ groups }: { groups: NavGroup[] }) {
  const l = useL();
  const language = useLanguage();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { search, onSearchChange, data, isLoading } = useStaticSearch({
    // the index is a static file, so it needs the sub path of the site
    from: `${basePath}/api/search`,
    locale: language,
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) || event.shiftKey) return;
      event.preventDefault();
      setOpen((value) => !value);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function go(url: string) {
    setOpen(false);
    onSearchChange('');
    router.push(url);
  }

  // tables and raw component markup make poor result lines
  const results = (data?.items ?? []).flatMap((item) =>
    item.type === 'table' || item.content.trimStart().startsWith('<') ? [] : [item],
  );
  const placeholder = l({ en: 'Search documentation...', de: 'Doku durchsuchen...' });

  return (
    <>
      <Button
        variant="outline"
        className="relative h-8 w-full justify-start rounded-lg border-none bg-muted pl-3 font-normal text-foreground shadow-none transition-colors hover:bg-muted/50 md:w-48 lg:w-40 xl:w-64 dark:bg-card"
        onClick={() => setOpen(true)}
      >
        <span className="hidden xl:inline-flex">{placeholder}</span>
        <span className="inline-flex xl:hidden">{l({ en: 'Search...', de: 'Suchen...' })}</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="top-1/3 translate-y-0 rounded-xl border-none bg-clip-padding p-2 pb-11 shadow-2xl ring-4 ring-neutral-200/80 dark:bg-neutral-900 dark:ring-neutral-800"
        >
          <DialogHeader className="sr-only">
            <DialogTitle>{placeholder}</DialogTitle>
            <DialogDescription>{l({ en: 'Search the documentation.', de: 'Durchsuche die Doku.' })}</DialogDescription>
          </DialogHeader>
          {/* results come from the search index, so cmdk must not filter them again */}
          <Command
            shouldFilter={false}
            className="rounded-none! bg-transparent p-0 **:data-[slot=command-input-wrapper]:p-0 **:data-[slot=input-group]:h-9! **:data-[slot=input-group]:rounded-md! **:data-[slot=input-group]:border-input **:data-[slot=input-group]:bg-input/50"
          >
            <CommandInput value={search} onValueChange={onSearchChange} placeholder={placeholder} />
            <CommandList className="h-80 max-h-80 scroll-pt-2 scroll-pb-1.5">
              <CommandEmpty className="py-12 text-center text-sm text-muted-foreground">
                {isLoading
                  ? l({ en: 'Searching...', de: 'Suche...' })
                  : l({ en: 'No results found.', de: 'Keine Ergebnisse.' })}
              </CommandEmpty>
              {search.length === 0
                ? groups.map((group) => (
                    <CommandGroup key={group.title.en} heading={l(group.title)} className={groupClass}>
                      {group.items.map((item) => (
                        <MenuItem key={item.url} value={item.url} onSelect={() => go(item.url)}>
                          <ArrowRight />
                          {l(item.name)}
                        </MenuItem>
                      ))}
                    </CommandGroup>
                  ))
                : results.length > 0 && (
                    <CommandGroup heading={l({ en: 'Results', de: 'Ergebnisse' })} className={groupClass}>
                      {results.map((item) => {
                        const Icon = resultIcons[item.type];
                        return (
                          <MenuItem key={item.id} value={item.id} onSelect={() => go(item.url)}>
                            <Icon />
                            <span className={item.type === 'page' ? '' : 'truncate font-normal text-muted-foreground'}>
                              {item.content.replace(/[*`]/g, '')}
                            </span>
                          </MenuItem>
                        );
                      })}
                    </CommandGroup>
                  )}
            </CommandList>
          </Command>
          <div className="absolute inset-x-0 bottom-0 z-20 flex h-10 items-center gap-2 rounded-b-xl border-t border-t-neutral-100 bg-neutral-50 px-4 text-xs font-medium text-muted-foreground dark:border-t-neutral-700 dark:bg-neutral-800">
            <kbd className="pointer-events-none flex h-5 items-center justify-center gap-1 rounded border bg-background px-1 font-sans text-[0.7rem] font-medium text-muted-foreground select-none [&_svg]:size-3">
              <CornerDownLeft />
            </kbd>
            {l({ en: 'Go to Page', de: 'Seite öffnen' })}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
