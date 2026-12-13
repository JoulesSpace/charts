'use client';

import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { RotateCcw } from 'lucide-react';
import { cn } from 'cn';
import { useTheme } from 'fumadocs-ui/provider/base';
import { Button } from '@/components/ui/button';
import { defaultChartColors, setAllChartColors, useChartColors } from '@/lib/chart-colors';
import { mixedPresets, shadePresets } from '@/lib/chart-presets';
import { type HomeDataset, homeDatasets } from '@/lib/home-datasets';
import { useL } from '@/lib/i18n';

/** Single-hue palettes shown in the strip; the theming page has all of them. */
const shades = ['Emerald', 'Amber', 'Gray', 'Pink'];

const palettes = [
  { name: 'Default', colors: defaultChartColors },
  // the default is Vivid, so it is not shown twice
  ...mixedPresets.filter((preset) => preset.name !== 'Vivid'),
  ...shades.flatMap((name) => shadePresets.filter((preset) => preset.name === name)),
];

/** Width of one item and the gap between two, in px. A strip moves by their sum. */
const itemWidth = 124;
const gap = 8;
const step = itemWidth + gap;
/** One hop: glide to the next item, then rest on it. */
const glide = 900;
const rest = 2300;

/** How many items a strip draws to each side of the middle; enough to fill wide screens during a glide. */
const reach = 14;

/** `value` wrapped into 0..count-1, also for negative values. */
const wrap = (value: number, count: number) => ((value % count) + count) % count;

/**
 * The position of an endless strip: a whole number that only ever counts up or down, never wraps, so every
 * move is one smooth glide. The item in the middle is `position` modulo `count`. `running` lets it hop by
 * `direction` on its own, first after `delay` ms.
 */
function useHop(count: number, direction: 1 | -1, running: boolean, delay: number) {
  const [position, setPosition] = useState(0);

  const move = useCallback((by: number) => setPosition((current) => current + by), []);

  useEffect(() => {
    if (!running || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let interval = 0;
    const start = window.setTimeout(() => {
      move(direction);
      interval = window.setInterval(() => move(direction), glide + rest);
    }, delay);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(interval);
    };
  }, [running, direction, delay, move]);

  /** Glide to the nearest place where item `index` is in the middle. */
  const goTo = useCallback(
    (index: number) =>
      setPosition((current) => {
        const ahead = wrap(index - current, count);
        return current + (ahead > count / 2 ? ahead - count : ahead);
      }),
    [count],
  );

  return { position, move, goTo, index: wrap(position, count) };
}

/**
 * A row of items that keeps one in the middle, with its `title` on the left. It glides when `position`
 * changes, can be dragged or scrolled sideways to spin it (`onSpin`), and reports clicks on an item (`onPick`).
 */
function Strip({
  title,
  count,
  position,
  onSpin,
  onPick,
  onHover,
  renderItem,
}: {
  title: string;
  count: number;
  position: number;
  /** The user moved the strip by this many items. */
  onSpin: (by: number) => void;
  onPick: (index: number) => void;
  onHover: (hovered: boolean) => void;
  renderItem: (index: number) => ReactNode;
}) {
  // a drag: where it started, how many items it has moved the strip so far, and whether it moved at all
  const drag = useRef<{ x: number; moved: number; dragged: boolean } | null>(null);
  const wheel = useRef(0);

  function onPointerMove(event: PointerEvent) {
    if (!drag.current) return;
    const distance = event.clientX - drag.current.x;
    if (Math.abs(distance) > 6) drag.current.dragged = true;
    // dragging to the left brings the items on the right into the middle
    const items = -Math.round(distance / step);
    if (items !== drag.current.moved) {
      onSpin(items - drag.current.moved);
      drag.current.moved = items;
    }
  }

  return (
    <div className="relative w-full">
      {/* sits on the faded left end of the strip */}
      <p className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center text-sm font-medium">{title}</p>
      <div
        role="group"
        aria-label={title}
        className="h-10 cursor-grab touch-pan-y overflow-hidden select-none mask-[linear-gradient(to_right,transparent_8%,black_30%,black_75%,transparent)] active:cursor-grabbing"
        onPointerEnter={() => onHover(true)}
        onPointerLeave={() => onHover(false)}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, moved: 0, dragged: false };
        }}
        onPointerMove={onPointerMove}
        onPointerUp={() => {
          // keep `dragged` for the click that follows, then forget the drag
          window.setTimeout(() => (drag.current = null));
        }}
        onPointerCancel={() => (drag.current = null)}
        // a drag ends with a click on the item under the pointer; that is not a pick
        onClickCapture={(event) => {
          if (drag.current?.dragged) event.stopPropagation();
        }}
        onWheel={(event) => {
          // sideways scrolling (trackpad, shift + wheel) spins the strip
          if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
          wheel.current += event.deltaX;
          if (Math.abs(wheel.current) < 60) return;
          onSpin(Math.sign(wheel.current));
          wheel.current = 0;
        }}
      >
        <div
          className="relative ml-[50%] h-full w-0"
          style={{
            transform: `translateX(${-(position * step + itemWidth / 2)}px)`,
            // slow start, slow stop: the strip hops from item to item instead of sliding evenly
            transition: `transform ${glide}ms cubic-bezier(0.45, 0, 0.55, 1)`,
          }}
        >
          {/* every place on the endless strip keeps its own element, so nothing jumps when the strip moves on */}
          {Array.from({ length: reach * 2 + 1 }, (_, offset) => {
            const slot = position - reach + offset;
            // one full round of items around the middle is reachable by keyboard and screen readers
            const near = slot - position >= -Math.floor(count / 2) && slot - position < Math.ceil(count / 2);

            return (
              <button
                key={slot}
                type="button"
                aria-pressed={slot === position}
                tabIndex={near ? 0 : -1}
                aria-hidden={!near}
                onClick={() => onPick(wrap(slot, count))}
                style={{ width: itemWidth, left: slot * step }}
                className={cn(
                  'absolute top-0.5 flex h-9 items-center justify-center gap-2 rounded-lg border text-xs font-medium text-muted-foreground transition-[scale,color,border-color] duration-500',
                  'hover:text-foreground aria-pressed:scale-105 aria-pressed:border-foreground aria-pressed:text-foreground',
                )}
              >
                {renderItem(wrap(slot, count))}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * Two strips above the charts of the start page. The upper one steps through data sets, the lower one, in
 * the other direction, through chart palettes; the charts below show the data and the palette in the middle.
 * New data morphs the charts, a new palette makes them draw themselves again.
 * Dragging a strip spins it. A click keeps the item: a palette for the whole site, a data set for this page.
 */
export function HomeShowcase({ children }: { children: (dataset: HomeDataset) => ReactNode }) {
  const l = useL();
  const { resolvedTheme } = useTheme();
  // the server does not know the color mode: render light first, like the server did, then the real mode
  const inBrowser = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const mode = inBrowser && resolvedTheme === 'dark' ? 'dark' : 'light';

  const picked = useChartColors();
  const hasPalette = Boolean(picked.light || picked.dark);
  const [keptData, setKeptData] = useState(false);
  const [hovered, setHovered] = useState(false);

  const palette = useHop(palettes.length, 1, !hasPalette && !hovered, glide + rest);
  // the data strip runs the other way and hops in the rests of the palette strip
  const data = useHop(homeDatasets.length, -1, !keptData && !hovered, (glide + rest) / 2);

  // a kept palette sits in the middle, also after a reload: the nearest place on the strip that shows it
  const keptIndex = palettes.findIndex((item) => JSON.stringify(item.colors) === JSON.stringify(picked));
  const ahead = wrap(keptIndex - palette.position, palettes.length);
  const palettePosition =
    hasPalette && keptIndex !== -1
      ? palette.position + (ahead > palettes.length / 2 ? ahead - palettes.length : ahead)
      : palette.position;

  // while stepping, the palette in the middle colors the charts below; a kept palette already colors the whole site
  const colors = hasPalette
    ? undefined
    : (Object.fromEntries(
        palettes[palette.index].colors[mode].map((color, index) => [`--chart-${index + 1}`, color]),
      ) as CSSProperties);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2">
        <Strip
          title={l({ en: 'Data driven', de: 'Datengetrieben' })}
          count={homeDatasets.length}
          position={data.position}
          onHover={setHovered}
          onSpin={(by) => {
            setKeptData(false);
            data.move(by);
          }}
          onPick={(index) => {
            data.goTo(index);
            setKeptData(true);
          }}
          renderItem={(index) => {
            const Icon = homeDatasets[index].icon;
            return (
              <>
                <Icon className="size-3.5" />
                {l(homeDatasets[index].name)}
              </>
            );
          }}
        />
        <Strip
          title={l({ en: 'Themeable', de: 'Gestaltbar' })}
          count={palettes.length}
          position={palettePosition}
          onHover={setHovered}
          onSpin={(by) => {
            // spinning is trying out: a kept palette is let go
            if (hasPalette) setAllChartColors(undefined);
            palette.move(by);
          }}
          onPick={(index) => {
            palette.goTo(index);
            setAllChartColors(palettes[index].name === 'Default' ? undefined : palettes[index].colors);
          }}
          renderItem={(index) => (
            <>
              <span className="flex overflow-hidden rounded-sm">
                {palettes[index].colors[mode].map((color, part) => (
                  <span key={part} className="h-3.5 w-2" style={{ background: color }} />
                ))}
              </span>
              {palettes[index].name}
            </>
          )}
        />
        <div className="flex h-7 items-center gap-2 text-xs text-muted-foreground">
          {hasPalette || keptData ? (
            <>
              {hasPalette
                ? l({ en: 'Your palette is used on the whole site.', de: 'Deine Palette gilt für die ganze Seite.' })
                : l({ en: 'Showing the data set you picked.', de: 'Zeigt den gewählten Datensatz.' })}
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-xs"
                onClick={() => {
                  setAllChartColors(undefined);
                  setKeptData(false);
                }}
              >
                <RotateCcw />
                {l({ en: 'Keep cycling', de: 'Weiter durchlaufen' })}
              </Button>
            </>
          ) : (
            l({ en: 'Drag to spin, click to keep.', de: 'Ziehen zum Drehen, klicken zum Behalten.' })
          )}
        </div>
      </div>
      {/* a new key per palette mounts the charts again, which replays their drawing; new data only morphs them */}
      <div key={wrap(palettePosition, palettes.length)} style={colors}>
        {children(homeDatasets[data.index])}
      </div>
    </div>
  );
}
