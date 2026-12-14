"use client"

import * as React from "react"

import { AreaChart } from "@/components/charts/area-chart"
import { ChartCard, type ChartCardExport, type ChartCardProps } from "@/components/charts/chart-card"
import { Button } from "@/components/ui/button"
import { type ChartConfig } from "@/components/ui/chart"
import { type ChartExportSize, downloadPicture, fileNameFor } from "@/lib/chart-export"

// made-up numbers for the example
export const sample = [
  { year: "2019", solar: 12, wind: 30 },
  { year: "2020", solar: 16, wind: 33 },
  { year: "2021", solar: 21, wind: 35 },
  { year: "2022", solar: 29, wind: 38 },
  { year: "2023", solar: 38, wind: 40 },
  { year: "2024", solar: 49, wind: 41 },
  { year: "2025", solar: 61, wind: 43 },
]

const config = {
  solar: { label: "Solar", color: "var(--chart-1)" },
  wind: { label: "Wind", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

const sizes: ChartExportSize[] = ["1:1", "4:5", "9:16", "16:9"]
const title = "Solar passed wind in 2023"

type DemoProps = Partial<Omit<ChartCardProps, "data">> & {
  data?: Row[]
  /** The config of the chart inside the card. */
  chartConfig?: ChartConfig
  /** The texts of the buttons below the card; `{size}` stands for the shape. */
  buttons?: { preview: string; drawing: string; download: string }
}

const englishButtons = { preview: "Preview all four sizes", drawing: "Drawing...", download: "Download {size} as PNG" }

function ExportSizes({ data = sample, chartConfig = config, buttons = englishButtons, ...props }: DemoProps) {
  const name = typeof props.title === "string" ? props.title : title
  const card = React.useRef<ChartCardExport>(null)
  const [previews, setPreviews] = React.useState<{ size: ChartExportSize; src: string }[]>([])
  const [busy, setBusy] = React.useState(false)

  // one picture after the other: the card draws the chart again in each shape
  async function preview() {
    if (!card.current) return
    setBusy(true)
    const next = []
    for (const size of sizes) {
      const picture = await card.current.picture({ size, credit: true })
      next.push({ size, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(picture.svg)}` })
    }
    setPreviews(next)
    setBusy(false)
  }

  async function download(size: ChartExportSize) {
    const picture = await card.current?.picture({ size, credit: true })
    if (picture) await downloadPicture(picture, "png", `${fileNameFor(name)}-${size.replace(":", "x")}`)
  }

  return (
    <div className="flex flex-col gap-4">
      <ChartCard
        exportRef={card}
        title={title}
        subtitle="Electricity generated, terawatt hours per year"
        source="Source: sample data, made up for this example"
        {...props}
      >
        <AreaChart data={data} config={chartConfig} index="year" showLegend showValueAxis />
      </ChartCard>
      <Button variant="outline" className="self-start" disabled={busy} onClick={preview}>
        {busy ? buttons.drawing : buttons.preview}
      </Button>
      {previews.length ? (
        <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-4">
          {previews.map(({ size, src }) => (
            <button
              key={size}
              type="button"
              onClick={() => download(size)}
              className="flex flex-col items-center gap-1 rounded-md text-xs text-muted-foreground"
              title={buttons.download.replace("{size}", size)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a generated picture, not a page asset */}
              <img src={src} alt={`${name}, ${size}`} className="w-full rounded border shadow-xs" />
              {size}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** Pictures in four shapes from your own buttons, through the card's `exportRef`. */
export function ChartExportDemo(props: DemoProps) {
  return <ExportSizes {...props} />
}
