import { getChart } from '@/lib/charts';

/** Live preview of a chart from the registry, used in the docs. */
export function ChartPreview({ name }: { name: string }) {
  const chart = getChart(name);
  if (!chart) throw new Error(`Unknown chart: ${name}`);
  const Chart = chart.component;

  return (
    <div className="not-prose flex justify-center rounded-xl border p-4 md:p-10">
      <div className="w-full max-w-md">
        <Chart />
      </div>
    </div>
  );
}
