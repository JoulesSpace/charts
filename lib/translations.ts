import type { Language } from './i18n';

/** German texts for the docs UI (Fumadocs). Missing keys stay English. */
const de: Record<string, string> = {
  'Copy Anchor Link(heading anchor)(aria-label)': 'Link zur Überschrift kopieren',
  'Copied Anchor Link(heading anchor)(aria-label)': 'Link kopiert',
  'Copy Text(code block)(aria-label)': 'Text kopieren',
  'Copied Text(code block)(aria-label)': 'Text kopiert',
  'Search(search trigger)': 'Suchen',
  'Search(search dialog)': 'Suchen',
  'No results found(search dialog)': 'Keine Ergebnisse',
  'On this page(table of contents)': 'Auf dieser Seite',
  'Table of Contents(inline table of contents)': 'Inhalt',
  'No Headings(table of contents)': 'Keine Überschriften',
  'Next Page(pagination)': 'Nächste Seite',
  'Previous Page(pagination)': 'Vorherige Seite',
  'Copy Markdown(page actions)': 'Markdown kopieren',
  'Copied Markdown(page actions)': 'Markdown kopiert',
  'Open(page actions)': 'Öffnen',
  'Open in GitHub(page actions)': 'In GitHub öffnen',
  'Choose a language(language switcher)': 'Sprache wählen',
  'Language(language switcher)': 'Sprache',
  'Theme(site menu)': 'Design',
  'Page Not Found(404 not found page)': 'Seite nicht gefunden',
  'Back to Home(404 not found page)': 'Zur Startseite',
};

export const uiTranslations: Record<Language, Record<string, string>> = { en: {}, de };
