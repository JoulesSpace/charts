import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findNeighbour } from 'fumadocs-core/page-tree';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CopyPageButton } from '@/components/copy-page-button';
import { DocsToc } from '@/components/docs-toc';
import { Localized } from '@/components/localized';
import { getMDXComponents } from '@/components/mdx';
import { Button } from '@/components/ui/button';
import { type Language, languages, type Translated } from '@/lib/languages';
import { basePath, siteUrl } from '@/lib/shared';
import { source } from '@/lib/source';

/** Everything of a page that depends on the language. A missing translation falls back to English. */
async function loadVersion(slug: string[] | undefined, language: Language) {
  const page = source.getPage(slug, language);
  if (!page) return null;

  const { body: MDX, toc } = await page.data.load();
  const { previous, next } = findNeighbour(source.getPageTree(language), page.url);

  return {
    title: page.data.title,
    description: page.data.description,
    toc,
    previous: previous ? String(previous.name) : undefined,
    next: next ? String(next.name) : undefined,
    markdown: `# ${page.data.title}\n\n${await page.data.getText('processed')}`,
    body: (
      <MDX
        components={getMDXComponents({
          // this allows you to link to other pages with relative file paths
          a: createRelativeLink(source, page),
        })}
      />
    ),
  };
}

export default async function Page(props: PageProps<'/docs/[[...slug]]'>) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const versions = await Promise.all(languages.map((language) => loadVersion(params.slug, language)));
  const english = versions[0]!;
  /** One value per language, taken from each version of the page. */
  const each = <T,>(pick: (version: typeof english) => T) =>
    Object.fromEntries(
      languages.map((language, index) => [language, pick(versions[index] ?? english)]),
    ) as Translated<T>;

  const { previous, next } = findNeighbour(source.getPageTree(), page.url);

  return (
    <div className="flex items-stretch text-[15px]">
      <article className="mx-auto flex w-full max-w-2xl min-w-0 flex-1 flex-col gap-8 px-0 py-6 lg:py-8">
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-4">
            <h1 className="min-w-0 scroll-m-24 text-3xl font-semibold tracking-tight break-words hyphens-auto">
              <Localized {...each((version) => version.title)} />
            </h1>
            <div className="flex items-center gap-2 pt-1">
              <div className="hidden sm:block">
                <CopyPageButton
                  markdown={each((version) => version.markdown)}
                  markdownUrl={`${basePath}/llms.mdx${page.url}.md`}
                  pageUrl={`${siteUrl}${page.url}`}
                />
              </div>
              {previous && (
                <Button asChild variant="secondary" size="icon-sm" className="size-7 shadow-none">
                  <Link href={previous.url}>
                    <ArrowLeft />
                    <span className="sr-only">
                      <Localized {...each((version) => version.previous)} />
                    </span>
                  </Link>
                </Button>
              )}
              {next && (
                <Button asChild variant="secondary" size="icon-sm" className="size-7 shadow-none">
                  <Link href={next.url}>
                    <ArrowRight />
                    <span className="sr-only">
                      <Localized {...each((version) => version.next)} />
                    </span>
                  </Link>
                </Button>
              )}
            </div>
          </div>
          {page.data.description && (
            <p className="text-base text-balance text-muted-foreground">
              <Localized {...each((version) => version.description)} />
            </p>
          )}
        </div>
        <div className="prose w-full max-w-none flex-1">
          <Localized {...each((version) => version.body)} />
        </div>
        {/* long page names (German) are cut instead of pushing the page sideways on a phone */}
        <div className="flex h-16 min-w-0 items-center gap-2">
          {previous && (
            <Button asChild variant="secondary" size="sm" className="min-w-0 shrink shadow-none">
              <Link href={previous.url}>
                <ArrowLeft />
                <span className="truncate">
                  <Localized {...each((version) => version.previous)} />
                </span>
              </Link>
            </Button>
          )}
          {next && (
            <Button asChild variant="secondary" size="sm" className="ml-auto min-w-0 shrink shadow-none">
              <Link href={next.url}>
                <span className="truncate">
                  <Localized {...each((version) => version.next)} />
                </span>
                <ArrowRight />
              </Link>
            </Button>
          )}
        </div>
      </article>
      <div className="sticky top-(--header-height) hidden h-[calc(100svh-var(--header-height))] w-(--sidebar-width) shrink-0 overflow-y-auto py-8 pl-8 xl:block">
        <DocsToc toc={each((version) => version.toc)} />
      </div>
    </div>
  );
}

export function generateStaticParams() {
  // one URL per page; the language is chosen in the browser
  return source.getPages('en').map((page) => ({ slug: page.slugs }));
}

export async function generateMetadata(props: PageProps<'/docs/[[...slug]]'>): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  return {
    title: page.data.title,
    description: page.data.description,
  };
}
