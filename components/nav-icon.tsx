import {
  Activity,
  AlignCenterVertical,
  ChartArea,
  ChartBarStacked,
  ChartColumn,
  ChartLine,
  ChartNoAxesCombined,
  ChartPie,
  ChartScatter,
  Dumbbell,
  Grid2x2,
  Grid3x3,
  LayoutGrid,
  type LucideIcon,
  Map as MapIcon,
  Radar,
  Table2,
  Target,
  TrendingUp,
  UsersRound,
  ZoomIn,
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
  '/docs/charts/pictogram': UsersRound,
  '/docs/charts/slope': TrendingUp,
  '/docs/charts/dumbbell': Dumbbell,
  '/docs/charts/pyramid': AlignCenterVertical,
  '/docs/charts/diverging': ChartBarStacked,
  '/docs/charts/map': MapIcon,
  '/docs/charts/small-multiples': Grid2x2,
  '/docs/zoom': ZoomIn,
  '/docs/tables': LayoutGrid,
  '/docs/tables/data-grid': Grid3x3,
  '/docs/tables/live-data': Activity,
  '/docs/tables/data-table': Table2,
};

export function NavIcon({ url, className }: { url: string; className?: string }) {
  const Icon = icons[url];
  return Icon ? <Icon aria-hidden className={className} /> : null;
}
