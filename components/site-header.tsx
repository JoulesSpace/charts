import { CommandMenu } from '@/components/command-menu';
import { GitHubLink } from '@/components/github-link';
import { LanguageSwitcher } from '@/components/language-switcher';
import { MainNav } from '@/components/main-nav';
import { MobileNav } from '@/components/mobile-nav';
import { ModeSwitcher } from '@/components/mode-switcher';
import { Separator } from '@/components/ui/separator';
import { getDocsNav } from '@/lib/nav';

export function SiteHeader() {
  const groups = getDocsNav();

  return (
    <header className="sticky top-0 z-50 w-full bg-background">
      <div className="container-wrapper">
        <div className="flex h-(--header-height) items-center gap-2 **:data-[slot=separator]:h-4! **:data-[slot=separator]:self-center">
          <MobileNav groups={groups} />
          <MainNav />
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden md:flex">
              <CommandMenu groups={groups} />
            </div>
            <Separator orientation="vertical" className="hidden md:block" />
            <GitHubLink />
            <Separator orientation="vertical" />
            <LanguageSwitcher />
            <ModeSwitcher />
          </div>
        </div>
      </div>
    </header>
  );
}
