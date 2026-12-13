import { source } from '@/lib/source';
import { createFromSource } from 'fumadocs-core/search/server';

export const revalidate = false;

// one search index per language
export const { staticGET: GET } = createFromSource(source, {
  localeMap: {
    en: { language: 'english' },
    de: { language: 'german' },
  },
});
