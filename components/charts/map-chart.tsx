"use client"

import * as React from "react"
import { geoPath } from "d3-geo"

import type { ChartConfig } from "@/components/ui/chart"
import { ChartFrame, selectOpacity, type ChartFrameProps, type ChartSelectProps } from "@/components/charts/chart-frame"
import { useChartMessages } from "@/components/charts/chart-messages"
import { containerProps, styleFormatter, useChartStyle, type ChartStyleProps } from "@/components/charts/chart-style"
import { chartKeyLabel, formatNumber, plainText, SvgChartBox, SvgTooltip, useChartSize, useMarkFocus } from "@/components/charts/chart-svg"
import {
  detectGeoMap,
  geoFitTarget,
  geoIndex,
  geoMaps,
  geoProjection,
  geoScale,
  geoShapes,
  joinGeoRows,
  pointRadius,
  type GeoMapInfo,
  type GeoMapName,
  type GeoShape,
  type Topology,
} from "@/lib/core/geo-map"
import { loadGeoMap } from "@/lib/geo/load"

type Key<TData> = Extract<keyof TData, string>

export type MapChartProps<TData extends object> = {
  /** One object per region (choropleth) or per place (points). */
  data: TData[]
  /**
   * The map: "world" (countries), "germany", "austria", "switzerland", "usa" (their states), or "auto" (default):
   * the map the `location` values name, the world for points.
   */
  map?: GeoMapName | "auto"
  /** Your own shapes instead of a bundled map: TopoJSON or GeoJSON, with `projection` and `aspect` to fit them. */
  shapes?: Topology | GeoJSON.FeatureCollection
  /** Projection and height over width of your own `shapes` (default Mercator, aspect measured once loaded: give it to avoid a jump). */
  shapesInfo?: Partial<Pick<GeoMapInfo, "projection" | "aspect">>
  /** Choropleth: the key of the place column (country names or codes, state names or codes). */
  location?: Key<TData>
  /** The number to show: the colour of a region, or the size of a point. Points without it are all the same size. */
  value?: Key<TData>
  /** Points: the keys of latitude and longitude in degrees. Given both, the chart draws points on the map. */
  latitude?: Key<TData>
  longitude?: Key<TData>
  /** Points: the key of the name of each place, for the tooltip. */
  label?: Key<TData>
  /** The label of the value (legend and tooltip), as `config[value].label`, and its colour as `config[value].color`. */
  config?: ChartConfig
  /** Number of colour classes, 2 to 9 (default 5). */
  classes?: number
  /** Your own class limits, ascending, such as `[0, 10, 25, 50, 100]`; overrides `classes`. */
  limits?: number[]
  /** What the map shows: the whole map, the regions with data, or "auto" (default): the data when it covers a small part. */
  fit?: "auto" | "map" | "data"
  /** Points: the radius of the largest value in px (default 2.5 % of the width, 6 to 14 px). */
  maxRadius?: number
  /** The highest the map gets in px (default 520); it keeps its shape and centres. */
  maxHeight?: number
  /** Formats values in the tooltip and legend. Defaults to the style preset's. */
  valueFormatter?: (value: number) => string
  className?: string
} & ChartFrameProps &
  ChartSelectProps &
  ChartStyleProps

/** The point of a shape for its tooltip: the centre of its largest part, so France's tooltip sits in Europe. */
function anchorOf(path: ReturnType<typeof geoPath>, shape: GeoShape): [number, number] {
  if (shape.geometry.type === "Polygon") return path.centroid(shape)
  let best: [number, number] = path.centroid(shape)
  let area = -1
  for (const coordinates of shape.geometry.coordinates) {
    const part = { type: "Polygon", coordinates } as GeoJSON.Polygon
    const size = path.area(part)
    if (size > area) {
      area = size
      best = path.centroid(part)
    }
  }
  return best
}

const numberOf = (value: unknown) => {
  const number = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN
  return Number.isFinite(number) ? number : undefined
}

/** A compact number for the legend: 1.2k, 3.4M. */
const compact = (value: number, locale: string) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(value)

type Region = { id: string; name: string; shape: GeoShape; row?: object; value?: number; place: string }
type Point = { key: string; name: string; lat: number; lon: number; value?: number; row: object }

/**
 * A map with real shapes. A choropleth colours each region by its value in a few classes of one colour; a point
 * map puts a dot per place at its latitude and longitude, sized by the value (area, not radius). The shapes load
 * only when the chart draws them; the box has the map's shape from the start, so nothing moves when they arrive.
 * Hover, touch or arrow keys show the tooltip; colours follow the theme in light and dark mode.
 */
export function MapChart<TData extends object>({
  data,
  map = "auto",
  shapes: ownShapes,
  shapesInfo,
  location,
  value,
  latitude,
  longitude,
  label: labelKey,
  config = {},
  classes = 5,
  limits,
  fit = "auto",
  maxRadius,
  maxHeight = 520,
  valueFormatter: ownFormatter,
  className,
  preset,
  tone,
  onSelect,
  selected,
  loading,
  ...frame
}: MapChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  const { locale = "en" } = useChartMessages()
  const de = locale === "de"
  const valueFormatter = ownFormatter ?? styleFormatter(style)
  const container = containerProps(style)
  const rows = React.useMemo(() => (Array.isArray(data) ? (data as Record<string, unknown>[]) : []), [data])
  const pointsMode = Boolean(latitude && longitude)

  // which map: given, detected from the place names, or the world
  const mapName: GeoMapName = React.useMemo(() => {
    if (map !== "auto") return map
    if (!pointsMode && location) return detectGeoMap(rows.map((row) => row[location])) ?? "world"
    return "world"
  }, [map, pointsMode, location, rows])
  const info: GeoMapInfo = ownShapes
    ? { label: { en: "Map", de: "Karte" }, projection: shapesInfo?.projection ?? "mercator", aspect: shapesInfo?.aspect ?? 0.75 }
    : geoMaps[mapName]

  // the shapes, loaded when the chart is first drawn
  const [topology, setTopology] = React.useState<{ name: string; source: Topology | GeoJSON.FeatureCollection } | undefined>(undefined)
  const [failed, setFailed] = React.useState(false)
  React.useEffect(() => {
    if (ownShapes) return
    let live = true
    loadGeoMap(mapName).then(
      (source) => live && setTopology({ name: mapName, source }),
      () => live && setFailed(true)
    )
    return () => {
      live = false
    }
  }, [mapName, ownShapes])
  const source = ownShapes ?? (topology?.name === mapName ? topology.source : undefined)
  const shapes = React.useMemo(() => (source ? geoShapes(source) : []), [source])

  const valueLabel = value ? plainText(chartKeyLabel(config, value), value) : ""
  const color = value && (config[value] as { color?: string } | undefined)?.color ? (config[value] as { color: string }).color : "var(--chart-1)"
  const nameOf = React.useCallback((shape: GeoShape) => (de ? (shape.properties.de ?? shape.properties.name) : shape.properties.name), [de])

  // choropleth: rows joined to shapes
  const join = React.useMemo(() => {
    if (pointsMode || !location || !shapes.length) return undefined
    return joinGeoRows(rows, location, geoIndex(shapes))
  }, [pointsMode, location, shapes, rows])
  const regions: Region[] = React.useMemo(
    () =>
      shapes.map((shape) => {
        const row = join?.byId.get(shape.id)
        return { id: shape.id, name: nameOf(shape), shape, row, value: row && value ? numberOf((row as Record<string, unknown>)[value]) : undefined, place: row && location ? String((row as Record<string, unknown>)[location]) : shape.id }
      }),
    [shapes, join, nameOf, value, location]
  )
  const points: Point[] = React.useMemo(() => {
    if (!pointsMode || !latitude || !longitude) return []
    return rows.flatMap((row, index) => {
      const lat = numberOf(row[latitude])
      const lon = numberOf(row[longitude])
      if (lat === undefined || lon === undefined || Math.abs(lat) > 90 || Math.abs(lon) > 180) return []
      return [{ key: `${index}`, name: labelKey ? String(row[labelKey] ?? "") : `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon, value: value ? numberOf(row[value]) : undefined, row }]
    })
  }, [pointsMode, latitude, longitude, labelKey, value, rows])

  const values = pointsMode ? points.flatMap((point) => (point.value === undefined ? [] : [point.value])) : regions.flatMap((region) => (region.value === undefined ? [] : [region.value]))
  const scale = geoScale(values, { classes, limits, color })
  const filled = regions.filter((region) => region.value !== undefined)
  // keyboard order: regions with a value by name, or the points as given
  const focusable = pointsMode ? points : [...filled].sort((a, b) => a.name.localeCompare(b.name, locale))
  const focus = useMarkFocus(focusable.length)

  const [boxRef, size] = useChartSize<HTMLDivElement>()
  const width = size.width
  const height = size.height
  const pad = 4
  const fitTarget = React.useMemo(
    () => (shapes.length ? geoFitTarget(fit, shapes, new Set(filled.map((region) => region.id)), points.map((point) => [point.lon, point.lat])) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fit, shapes, filled.length, points]
  )
  const path = React.useMemo(() => {
    if (!fitTarget || !width || !height) return undefined
    return geoPath(geoProjection(info.projection, { x: pad, y: pad, width: width - pad * 2, height: height - pad * 2 }, fitTarget))
  }, [fitTarget, info.projection, width, height])
  const drawn = React.useMemo(() => (path ? new Map(regions.map((region) => [region.id, path(region.shape) ?? ""])) : new Map<string, string>()), [path, regions])
  const projected = React.useMemo(() => {
    const projection = path?.projection() as ((point: [number, number]) => [number, number] | null) | undefined
    return points.map((point) => (projection ? projection([point.lon, point.lat]) : null))
  }, [path, points])

  const largest = Math.max(0, ...values)
  const radiusMax = maxRadius ?? Math.max(6, Math.min(14, width * 0.025))
  const radiusOf = (point: Point) => (value && point.value !== undefined ? pointRadius(point.value, largest, radiusMax) : Math.max(3, radiusMax * 0.4))
  const text = (number: number | undefined) => (number === undefined ? (de ? "kein Wert" : "no value") : formatNumber(number, valueFormatter))

  // the text alternative: what the map shows, the highest and lowest, what did not match
  const ranked = [...(pointsMode ? points : filled)].filter((item) => item.value !== undefined).sort((a, b) => (b.value as number) - (a.value as number))
  const mapLabel = de ? info.label.de : info.label.en
  const unmatched = join?.unmatched ?? []
  const summary = [
    pointsMode
      ? de
        ? `${points.length} Orte auf der Karte (${mapLabel}).`
        : `${points.length} places on a map (${mapLabel}).`
      : de
        ? `${filled.length} von ${regions.length} Gebieten mit Wert (${mapLabel}).`
        : `${filled.length} of ${regions.length} regions with a value (${mapLabel}).`,
    ranked.length > 1
      ? de
        ? `Am höchsten: ${ranked[0].name} (${text(ranked[0].value)}), am niedrigsten: ${ranked[ranked.length - 1].name} (${text(ranked[ranked.length - 1].value)}).`
        : `Highest: ${ranked[0].name} (${text(ranked[0].value)}), lowest: ${ranked[ranked.length - 1].name} (${text(ranked[ranked.length - 1].value)}).`
      : "",
    unmatched.length ? (de ? `Nicht auf der Karte: ${unmatched.slice(0, 5).join(", ")}.` : `Not on the map: ${unmatched.slice(0, 5).join(", ")}.`) : "",
  ]
    .filter(Boolean)
    .join(" ")

  const title = typeof frame.title === "string" ? frame.title : undefined
  const chartLabel = title ?? (pointsMode ? (de ? `Punktkarte: ${mapLabel}` : `Point map: ${mapLabel}`) : de ? `Flächenkarte: ${mapLabel}` : `Choropleth map: ${mapLabel}`)
  const active = focus.active !== null ? focusable[focus.active] : undefined
  const describe = (item: Region | Point) => `${item.name}: ${valueLabel ? `${valueLabel} ` : ""}${text(item.value)}`

  const anchor = (): [number, number] | undefined => {
    if (!active || !path) return undefined
    if (pointsMode) return projected[points.indexOf(active as Point)] ?? undefined
    return anchorOf(path, (active as Region).shape)
  }
  const at = anchor()
  const tooltip =
    active && at ? (
      <SvgTooltip
        x={at[0]}
        y={at[1]}
        width={width}
        title={active.name}
        rows={[{ color: active.value === undefined ? undefined : scaleColor(active.value), label: valueLabel || (de ? "Wert" : "Value"), value: text(active.value) }]}
      />
    ) : null
  function scaleColor(number: number) {
    return pointsMode ? color : scale.color(scale.classOf(number))
  }

  const select = (item: Region | Point) => {
    if (!onSelect) return
    onSelect(pointsMode ? (item as Point).name : (item as Region).place)
  }
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (onSelect && active && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault()
      select(active)
      return
    }
    focus.onKeyDown(event)
  }
  const dim = (name: string) => (selected?.length ? selectOpacity(selected, name) : 1)

  // from the rows, not the loaded shapes, so the placeholder knows the legend row is coming
  const showLegend = Boolean(value) && rows.some((row) => numberOf(row[value as string]) !== undefined)
  const noData = !pointsMode && regions.some((region) => region.value === undefined)
  // the box: the map's own shape, never higher than maxHeight; cqw is the width of the wrapper
  const boxHeight = `min(${(info.aspect * 100).toFixed(2)}cqw, ${maxHeight}px)`
  const clipId = `map-clip-${React.useId().replace(/:/g, "")}`
  const empty = pointsMode ? points.length === 0 : !rows.length || !location

  return (
    <ChartFrame
      kind="map"
      label={chartLabel}
      explanation={{ text: summary }}
      empty={empty}
      loading={loading || (!source && !failed)}
      // the map's height as CSS (cqw is the width) plus the legend row, so the placeholder takes the same room
      skeletonHeight={`calc(${boxHeight} + ${showLegend ? 36 : 0}px)`}
      className={className}
      titleSize={style.titleSize}
      {...frame}
    >
      <div
        className="grid w-full min-w-0 gap-1 @container"
        data-slot="map-chart"
        data-map={ownShapes ? "custom" : mapName}
        data-unmatched={unmatched.length ? unmatched.join("|") : undefined}
        data-chart-preset={container["data-chart-preset"]}
        data-chart-tone={container["data-chart-tone"]}
      >
        <SvgChartBox
          config={config}
          boxRef={boxRef}
          size={size}
          label={chartLabel}
          description={frame.description ?? summary}
          announce={active ? describe(active) : undefined}
          className={`h-auto ${container.tabular} ${className ?? ""}`}
          style={{ height: boxHeight, maxWidth: `${(maxHeight / info.aspect).toFixed(0)}px`, marginInline: "auto", ...container.style }}
          overlay={tooltip}
          surfaceProps={{ onKeyDown, onBlur: focus.onBlur, onPointerLeave: () => focus.setActive(null), style: onSelect ? { cursor: "pointer" } : undefined }}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={0} y={0} width={width} height={height} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`} strokeLinejoin="round">
            {regions.map((region) => {
              const d = drawn.get(region.id)
              if (!d) return null
              const has = region.value !== undefined && !pointsMode
              const index = has ? (focusable as Region[]).indexOf(region) : -1
              return (
                <path
                  key={region.id}
                  d={d}
                  data-region={region.id}
                  fill={has ? scale.color(scale.classOf(region.value as number)) : "var(--muted)"}
                  stroke="var(--background)"
                  strokeWidth={0.6}
                  opacity={has ? dim(region.place) : 1}
                  onPointerEnter={has ? () => focus.setActive(index) : () => focus.setActive(null)}
                  onClick={has && onSelect ? () => select(region) : undefined}
                />
              )
            })}
            {!pointsMode && active ? (
              <path d={drawn.get((active as Region).id)} fill="none" stroke="var(--foreground)" strokeWidth={1.5} pointerEvents="none" />
            ) : null}
            {pointsMode
              ? points
                  .map((point, index) => ({ point, index, r: radiusOf(point) }))
                  // the largest first, so small places stay on top and reachable
                  .sort((a, b) => b.r - a.r || a.index - b.index)
                  .map(({ point, index, r }) => {
                    const xy = projected[index]
                    if (!xy) return null
                    const on = focus.active === index
                    return (
                      <circle
                        key={point.key}
                        cx={xy[0]}
                        cy={xy[1]}
                        r={r}
                        data-point={point.name}
                        fill={color}
                        fillOpacity={on ? 0.95 : 0.7}
                        stroke={on ? "var(--foreground)" : "var(--background)"}
                        strokeWidth={on ? 1.5 : 1}
                        opacity={dim(point.name)}
                        onPointerEnter={() => focus.setActive(index)}
                        onClick={onSelect ? () => select(point) : undefined}
                      />
                    )
                  })
              : null}
          </g>
        </SvgChartBox>
        {showLegend ? (
          <MapLegend
            title={valueLabel}
            scale={pointsMode ? undefined : scale}
            sizes={pointsMode ? [largest / 4, largest].map((size) => ({ value: size, r: pointRadius(size, largest, radiusMax) })) : undefined}
            color={color}
            format={(number) => (valueFormatter && pointsMode ? valueFormatter(number) : compact(number, locale))}
            noData={noData ? (de ? "Kein Wert" : "No data") : undefined}
          />
        ) : null}
      </div>
    </ChartFrame>
  )
}

/** The legend row, 32 px high: the colour classes with their limits, or two sample circles for a point map. */
function MapLegend({
  title,
  scale,
  sizes,
  color,
  format,
  noData,
}: {
  title: string
  scale?: ReturnType<typeof geoScale>
  sizes?: { value: number; r: number }[]
  color: string
  format: (value: number) => string
  noData?: string
}) {
  return (
    <div className="flex h-8 min-w-0 items-center justify-center gap-3 overflow-hidden text-xs text-muted-foreground" data-slot="map-legend">
      {title ? <span className="max-w-[40%] truncate @max-sm:hidden">{title}</span> : null}
      {scale ? (
        <div className="flex items-start" aria-hidden>
          {Array.from({ length: scale.classes }, (_, index) => (
            <div key={index} className="relative w-[min(2.75rem,12cqw)]">
              <div className="h-2.5" style={{ background: scale.color(index) }} />
              <span className="absolute top-3 left-0 -translate-x-1/2 text-[10px] leading-none tabular-nums">{format(scale.limits[index])}</span>
              {index === scale.classes - 1 ? (
                <span className="absolute top-3 right-0 translate-x-1/2 text-[10px] leading-none tabular-nums">{format(scale.limits[index + 1])}</span>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
      {sizes ? (
        <div className="flex items-center gap-2" aria-hidden>
          {sizes.map((size, index) => (
            <span key={index} className="flex items-center gap-1">
              <svg width={size.r * 2 + 2} height={size.r * 2 + 2} className="shrink-0">
                <circle cx={size.r + 1} cy={size.r + 1} r={size.r} fill={color} fillOpacity={0.7} stroke="var(--background)" />
              </svg>
              <span className="tabular-nums">{format(size.value)}</span>
            </span>
          ))}
        </div>
      ) : null}
      {noData ? (
        <span className="ml-2 flex shrink-0 items-center gap-1">
          <span className="h-2.5 w-4 bg-muted" />
          {noData}
        </span>
      ) : null}
    </div>
  )
}
