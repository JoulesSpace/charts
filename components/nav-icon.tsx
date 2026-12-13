import {
  Activity,
  ChartArea,
  ChartColumn,
  ChartLine,
  ChartNoAxesCombined,
  ChartPie,
  ChartScatter,
  Grid3x3,
  LayoutGrid,
  type LucideIcon,
  Radar,
  Table2,
  Target,
} from 'lucide-react';

/** Icons for the component pages in the docs navigation, by URL. Pages without an entry have no icon. */
const icons: Record<string, LucideIcon> = {
  '/docs/charts': LayoutGrid,
  '/docs/charts/area': ChartArea,
  '/docs/charts/bar': ChartColumn,
  '/docs/charts/line': ChartLine,
  '/docs/charts/pie': ChartPie,
  '/docs/charts/radar': Radar,
  '/docs/charts/radial': Target,
  '/docs/charts/composed': ChartNoAxesCombined,
  '/docs/charts/scatter': ChartScatter,
  '/docs/tables': LayoutGrid,
  '/docs/tables/data-grid': Grid3x3,
  '/docs/tables/live-data': Activity,
  '/docs/tables/data-table': Table2,
};

export function NavIcon({ url, className }: { url: string; className?: string }) {
  const Icon = icons[url];
  return Icon ? <Icon aria-hidden className={className} /> : null;
}
