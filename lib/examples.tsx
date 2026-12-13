import type { ComponentType } from "react"

export type ExampleRow = Record<string, unknown>

export type ExampleEntry = {
  /** Renders the example; `data` replaces its sample rows, any other prop overrides the example's. */
  component: ComponentType<Record<string, unknown>>
  /** The chart the example shows, for example "bar". */
  chart: string
  /** The sample rows the example ships with. */
  sample: ExampleRow[]
}

/** One example as the docs use it. The list of all examples is generated: lib/examples.generated.ts. */
export const entry = <TProps extends object, TRow extends object>(
  chart: string,
  component: ComponentType<TProps>,
  sample: readonly TRow[]
) => ({ chart, component, sample }) as unknown as ExampleEntry
