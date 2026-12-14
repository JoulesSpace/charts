import type * as PageTree from 'fumadocs-core/page-tree';
import { type Language, languages, type Translated } from './languages';
import { source } from './source';

export type NavItem = { name: Translated; url: string };
export type NavGroup = { title: Translated; items: NavItem[] };

export const mainNav: { title: Translated; url: string }[] = [
  { title: { en: 'Docs', de: 'Doku' }, url: '/docs' },
  { title: { en: 'Charts', de: 'Diagramme' }, url: '/docs/charts' },
  { title: { en: 'Tables', de: 'Tabellen' }, url: '/docs/tables' },
  { title: { en: 'Gallery', de: 'Galerie' }, url: '/gallery' },
];

const firstGroup: Translated = { en: 'Get Started', de: 'Erste Schritte' };
const overview: Translated = { en: 'Overview', de: 'Übersicht' };

/** The docs pages of one language as groups: the root pages, then one group per folder. */
function groupsOf(language: Language) {
  const groups: { title: string; items: { name: string; url: string }[] }[] = [
    { title: firstGroup[language], items: [] },
  ];

  const add = (items: { name: string; url: string }[], page: PageTree.Item, folder?: string) =>
    // the index page carries the name of its folder
    items.push({ name: page.name === folder ? overview[language] : String(page.name), url: page.url });

  for (const node of source.getPageTree(language).children) {
    if (node.type === 'page') add(groups[0].items, node);
    if (node.type !== 'folder') continue;

    const title = String(node.name);
    const items: { name: string; url: string }[] = [];
    if (node.index) add(items, node.index, title);
    for (const child of node.children) {
      if (child.type === 'page') add(items, child, title);
    }
    groups.push({ title, items });
  }

  return groups;
}

/** The docs pages as groups for the sidebar, the mobile menu and the search menu, in every language. */
export function getDocsNav(): NavGroup[] {
  const [first, ...rest] = languages.map((language) => ({ language, groups: groupsOf(language) }));

  return first.groups.map((group, groupIndex) => {
    const text = (pick: (g: (typeof first.groups)[number]) => string | undefined) =>
      Object.fromEntries([
        [first.language, pick(group)],
        ...rest.map((other) => [other.language, pick(other.groups[groupIndex]) ?? pick(group)]),
      ]) as Translated;

    return {
      title: text((g) => g?.title),
      items: group.items.map((item, itemIndex) => ({
        url: item.url,
        name: text((g) => g?.items.find((i) => i.url === item.url)?.name ?? g?.items[itemIndex]?.name),
      })),
    };
  });
}
