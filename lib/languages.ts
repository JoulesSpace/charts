/** The languages of the site. Plain data, usable in server and client code. */
export const languages = ['en', 'de'] as const;
export type Language = (typeof languages)[number];
export const languageNames: Record<Language, string> = { en: 'English', de: 'Deutsch' };
export const defaultLanguage: Language = 'en';

/** One value per language: `l({ en: "Charts", de: "Diagramme" })`. */
export type Translated<T = string> = Record<Language, T>;
