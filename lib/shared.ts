export const appName = '@JoulesSpace/charts';
export const appDescription =
  'Beautiful, responsive charts you just drop into your project like shadcn/ui components.';
export const docsRoute = '/docs';

export const gitConfig = {
  user: 'JoulesSpace',
  repo: 'charts',
  branch: 'main',
};

export const githubUrl = `https://github.com/${gitConfig.user}/${gitConfig.repo}`;

/** Path prefix when the site is served from a sub path (GitHub Pages). */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** Public URL of the site, also the base of the component registry. */
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joulesspace.github.io/charts';

/** URL of a registry item, as passed to `shadcn add`. */
export function registryUrl(name: string) {
  return `${siteUrl}/r/${name}.json`;
}
