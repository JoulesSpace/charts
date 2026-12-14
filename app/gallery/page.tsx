import { readFileSync } from 'node:fs';
import type { Metadata } from 'next';
import { GalleryHeader } from '@/components/gallery-header';
import { GalleryPage } from '@/components/gallery-page';
import { gallery } from '@/lib/gallery/meta';

export const metadata: Metadata = {
  title: 'Gallery',
  description:
    'Charts on real, openly licensed data: comparisons, rankings, shares, distributions, before and after, and makeovers of common chart mistakes. Copy the code, remix with your own CSV, export in any size.',
};

/** The code of every example, read from its file at build time for the copy buttons. */
function codes() {
  return Object.fromEntries(
    gallery.map((entry) => [entry.file, readFileSync(`components/gallery/${entry.file}.tsx`, 'utf8').replace(/\r\n/g, '\n').trimEnd()]),
  );
}

export default function Page() {
  return (
    <div className="container-wrapper flex flex-1 flex-col gap-8 py-8 lg:py-12">
      <GalleryHeader count={gallery.length} />
      <GalleryPage codes={codes()} />
    </div>
  );
}
