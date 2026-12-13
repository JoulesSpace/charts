import { charts } from '@/lib/charts';
import { registryUrl, siteUrl } from './shared';

/** A prompt users can paste into an AI coding agent to add charts to their project. */
export const agentPrompt = `Add charts to this project with the charts registry (${siteUrl}).

Setup
- The project must use shadcn/ui. If there is no components.json, run: npx shadcn@latest init
- Add a chart with: npx shadcn@latest add <url>

Available charts
${charts.map((chart) => `- ${chart.type}: ${registryUrl(chart.name)}`).join('\n')}

Rules
- The chart is copied into the project as source code. Edit that file, do not wrap it.
- Replace the sample data and the chartConfig with my data. Every series needs a key in chartConfig with a label and a color.
- Colors come from the theme tokens var(--chart-1) to var(--chart-5). Never hard-code colors, so light and dark mode keep working.
- Keep ChartContainer around the chart: it makes the chart responsive. Give it a min-h-* class when the parent has no height.
- Pick the chart by the data: line or area for a trend over time, bar to compare categories, pie or radial for parts of a whole (up to 5 parts), radar to compare a few items across several dimensions.

Docs for agents: ${siteUrl}/llms.txt`;
