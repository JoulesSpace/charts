/** The chart card and toolbar in German, for the German pages of the site: every text of both can be replaced. */
import type { ChartCardLabels } from '@/components/charts/chart-card';
import type { ChartToolbarLabels } from '@/components/charts/chart-toolbar';

/** The toolbar in German. */
export const germanToolbarLabels: ChartToolbarLabels = {
  toolbar: 'Diagrammaktionen',
  download: 'Herunterladen',
  png: 'PNG-Bild',
  svg: 'SVG-Vektor',
  csv: 'CSV-Daten',
  copyData: 'Daten als CSV kopieren',
  size: 'Größe',
  sizeAuto: 'Wie angezeigt',
  theme: 'Design',
  themeAuto: 'Wie angezeigt',
  themeLight: 'Hell',
  themeDark: 'Dunkel',
  credit: 'Kleinen Hinweis hinzufügen',
  copy: 'Bild kopieren',
  copied: 'Bild kopiert',
  copiedData: 'Daten kopiert',
  downloaded: 'Heruntergeladen',
  failed: 'Das hat nicht geklappt',
  dataView: 'Daten anzeigen',
  explainView: 'Diagramm erklären',
  fullScreen: 'Vollbild',
  exitFullScreen: 'Vollbild beenden',
  reset: 'Zurücksetzen',
  more: 'Weitere Aktionen',
};

/** The card in German. */
export const germanCardLabels: ChartCardLabels = {
  more: 'Weitere Aktionen',
  error: 'Das Diagramm konnte nicht geladen werden.',
  retry: 'Erneut versuchen',
  table: 'Daten des Diagramms',
  explanation: 'So liest man das',
  noExplanation: 'Für dieses Diagramm gibt es noch keine Erklärung.',
};
