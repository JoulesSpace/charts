import { charts } from '@/lib/charts';
import { registryUrl, siteUrl } from './shared';

/** A prompt users can paste into an AI coding agent to add charts to their project. */
export const agentPrompt = `# Add charts to this project

Use the charts registry at ${siteUrl}.

## Setup

- The project must use shadcn/ui. If there is no \`components.json\`, run \`npx shadcn@latest init\`.
- Add one chart with \`npx shadcn@latest add <url>\`.
- Add every chart at once with \`npx shadcn@latest add ${registryUrl('all')}\`.

## Available charts

${charts.map((chart) => `- **${chart.component}**: ${registryUrl(chart.name)}`).join('\n')}

## Rules

- A chart is copied to \`components/charts/\` as source code. Import it from there and pass my data as props.
- Every chart takes \`data\` (an array of objects) and \`config\` (label and color per series).
- Area, bar, line, radar and composed also take \`index\`, the key of the category or time field. Pie and radial take \`nameKey\` and \`valueKey\`. Scatter takes \`x\` and \`y\`.
- Colors come from the theme tokens \`var(--chart-1)\` to \`var(--chart-5)\`. **Never hard-code colors**, so light and dark mode keep working.
- The chart fills the width of its parent. Give it a height with \`className\` (for example \`h-64\`) when the parent has none.
- Pick the chart by the data: line or area for a trend over time, bar to compare categories, pie or radial for parts of a whole (up to 5 parts), radar to compare a few items across several dimensions, scatter for the relation between two numbers, composed to combine bars and lines.
- The props of each chart are listed on its docs page.
- For the full rules (which chart when, data types, every prop, every error code and its fix) read ${siteUrl}/skill/SKILL.md, or install it as a skill: \`npx shadcn@latest add ${registryUrl('chart-skill')}\`.

Docs for agents: ${siteUrl}/llms.txt`;
