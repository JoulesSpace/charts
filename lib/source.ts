import { defineI18n } from 'fumadocs-core/i18n';
import { llms, loader } from 'fumadocs-core/source';
import { defaultLanguage, languages } from './languages';
import { docsRoute } from './shared';
import { defineDocs } from 'fumadocs-mdx/macro';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';

const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    schema: pageSchema,
  },
  meta: {
    schema: metaSchema,
  },
});

/**
 * Every page can have a German version next to it: `page.mdx` (English) and `page.de.mdx`.
 * Both languages share one URL; the visitor's language picks the version (see `lib/i18n.tsx`).
 */
export const i18n = defineI18n({
  languages: [...languages],
  defaultLanguage,
  hideLocale: 'always',
  parser: 'dot',
});

// See https://fumadocs.dev/docs/headless/source-api for more info
export const source = loader({
  baseUrl: docsRoute,
  i18n,
  source: docs.toFumadocsSource(),
  plugins: [],
});

export const docsLlms = llms(source, {
  renderPage: async (page) => `# ${page.data.title} (${page.url})

${await page.data.getText('processed')}`,
  // link to the files under `/llms.mdx`
  renderUrl: (item) => (/^\/.*\.(md|txt)$/.test(item.url) ? `/llms.mdx${item.url}` : item.url),
});
