# Style presets and tone

Generated from `components/charts/chart-style.ts`. A preset says what the chart is for; it never sets colors, it
decides how the active palette and theme are used. `tone` moves any preset towards `serious` (thinner, square,
no motion) or `playful` (bolder, rounder, livelier); without it a preset keeps its own tone.

```tsx
<BarChart data={data} config={config} index="month" preset="business" />
<LineChart data={data} config={config} index="month" preset="research" tone="playful" />
```

|  | `(none)` | `research` | `business` | `marketing` | `editorial` | `dashboard` |
| --- | --- | --- | --- | --- | --- | --- |
| for | the library default | papers, theses, lab reports | reports, slides, board decks | landing pages, social posts | articles and data stories | apps and live screens |
| tone | neutral | serious | neutral | playful | neutral | neutral |
| line width | 2 | 1.25 | 2 | 3 | 2 | 1.5 |
| corner radius | 6 | 0 | 4 | 12 | 1 | 3 |
| grid | value | value | value | none | value | value |
| value axis | chart default | shown | hidden | hidden | shown | shown |
| value labels | chart default | off | on | on | off | off |
| numbers | plain | exact | compact | compact | compact | compact |
| legend | chart default | top | top | bottom | top | top |
| palette use | all | all | all | all | highlight | all |
| markers on lines | no | yes | no | no | no | no |
| motion | Recharts default | none | 450 ms | 900 ms | 600 ms | 250 ms |

For a page or the whole app:

```tsx
import { ChartStyleProvider } from "@/components/charts/chart-style"

<ChartStyleProvider preset="dashboard" tone="serious">{children}</ChartStyleProvider>
```

Which setting wins, weakest first: the library default, `ChartStyleProvider`, the chart's `preset` and `tone`,
the chart's own props (`showGrid`, `showLegend`, `showLabels`, `strokeWidth`, `radius`, ...).

Pick by where the chart lives: a paper or thesis `research`; a report or slide `business`; a landing page or post
`marketing`; an article `editorial` (first series in color, the rest grey); an app screen `dashboard`.
