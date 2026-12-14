import { readFileSync } from 'node:fs';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ServerCodeBlock } from 'fumadocs-ui/components/codeblock.rsc';
import { GalleryItemView } from '@/components/gallery-item';
import { gallery, galleryEntry } from '@/lib/gallery/meta';

export const dynamicParams = false;

export function generateStaticParams() {
  return gallery.map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata(props: PageProps<'/gallery/[slug]'>): Promise<Metadata> {
  const entry = galleryEntry((await props.params).slug);
  if (!entry) return {};
  return { title: `${entry.title.en} - Gallery`, description: entry.description.en };
}

export default async function Page(props: PageProps<'/gallery/[slug]'>) {
  const entry = galleryEntry((await props.params).slug);
  if (!entry) notFound();
  const code = readFileSync(`components/gallery/${entry.file}.tsx`, 'utf8').replace(/\r\n/g, '\n').trimEnd();

  return (
    <div className="container-wrapper flex flex-1 flex-col py-6 lg:py-10">
      <GalleryItemView
        slug={entry.slug}
        code={code}
        codeBlock={<ServerCodeBlock code={code} lang="tsx" themes={{ light: 'github-light', dark: 'github-dark' }} />}
      />
    </div>
  );
}
