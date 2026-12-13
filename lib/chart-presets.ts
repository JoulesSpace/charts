import type { ChartColors } from "@/lib/chart-colors"

type Preset = { name: string; colors: Required<ChartColors> }

/**
 * Palettes of five different hues, for charts whose series are different things. Neighbouring colors were
 * checked to stay apart for common color-vision deficiencies, in light and in dark mode.
 */
export const mixedPresets: Preset[] = [
  {
    name: "Vivid",
    colors: {
      light: ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4"],
      dark: ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181"],
    },
  },
  {
    name: "Ocean",
    colors: {
      light: ["#2563eb", "#0d9488", "#7c3aed", "#0891b2", "#db2777"],
      dark: ["#3b82f6", "#0d9488", "#8b5cf6", "#0891b2", "#db2777"],
    },
  },
  {
    name: "Sunset",
    colors: {
      light: ["#e11d48", "#d97706", "#7c3aed", "#ea580c", "#0284c7"],
      dark: ["#e11d48", "#d97706", "#8b5cf6", "#ea580c", "#0891d1"],
    },
  },
  {
    name: "Earth",
    colors: {
      light: ["#c2410c", "#0d9488", "#a16207", "#4f6bd8", "#65a30d"],
      dark: ["#d2500f", "#0d9488", "#b7791f", "#6477e0", "#65a30d"],
    },
  },
  {
    name: "Soft",
    colors: {
      light: ["#5b93dd", "#e8855c", "#3fb991", "#dba032", "#cf7fc2"],
      dark: ["#5b93dd", "#d87248", "#36a883", "#c08a1f", "#c070b3"],
    },
  },
]

/**
 * Palettes of one hue in five shades: the chart colors of the shadcn/ui color themes
 * (https://github.com/shadcn-ui/ui, MIT). They suit series that are steps of the same thing.
 */
export const shadePresets: Preset[] = [
  {
    name: "Gray",
    colors: {
      light: ["oklch(0.87 0 0)", "oklch(0.556 0 0)", "oklch(0.439 0 0)", "oklch(0.371 0 0)", "oklch(0.269 0 0)"],
      // lighter in dark mode, so the darkest shade stays visible on the dark surface
      dark: ["oklch(0.922 0 0)", "oklch(0.708 0 0)", "oklch(0.556 0 0)", "oklch(0.439 0 0)", "oklch(0.371 0 0)"],
    },
  },
  {
    name: "Amber",
    colors: {
      light: ["oklch(0.879 0.169 91.605)", "oklch(0.769 0.188 70.08)", "oklch(0.666 0.179 58.318)", "oklch(0.555 0.163 48.998)", "oklch(0.473 0.137 46.201)"],
      dark: ["oklch(0.879 0.169 91.605)", "oklch(0.769 0.188 70.08)", "oklch(0.666 0.179 58.318)", "oklch(0.555 0.163 48.998)", "oklch(0.473 0.137 46.201)"],
    },
  },
  {
    name: "Orange",
    colors: {
      light: ["oklch(0.837 0.128 66.29)", "oklch(0.705 0.213 47.604)", "oklch(0.646 0.222 41.116)", "oklch(0.553 0.195 38.402)", "oklch(0.47 0.157 37.304)"],
      dark: ["oklch(0.837 0.128 66.29)", "oklch(0.705 0.213 47.604)", "oklch(0.646 0.222 41.116)", "oklch(0.553 0.195 38.402)", "oklch(0.47 0.157 37.304)"],
    },
  },
  {
    name: "Red",
    colors: {
      light: ["oklch(0.808 0.114 19.571)", "oklch(0.637 0.237 25.331)", "oklch(0.577 0.245 27.325)", "oklch(0.505 0.213 27.518)", "oklch(0.444 0.177 26.899)"],
      dark: ["oklch(0.808 0.114 19.571)", "oklch(0.637 0.237 25.331)", "oklch(0.577 0.245 27.325)", "oklch(0.505 0.213 27.518)", "oklch(0.444 0.177 26.899)"],
    },
  },
  {
    name: "Rose",
    colors: {
      light: ["oklch(0.81 0.117 11.638)", "oklch(0.645 0.246 16.439)", "oklch(0.586 0.253 17.585)", "oklch(0.514 0.222 16.935)", "oklch(0.455 0.188 13.697)"],
      dark: ["oklch(0.81 0.117 11.638)", "oklch(0.645 0.246 16.439)", "oklch(0.586 0.253 17.585)", "oklch(0.514 0.222 16.935)", "oklch(0.455 0.188 13.697)"],
    },
  },
  {
    name: "Pink",
    colors: {
      light: ["oklch(0.823 0.12 346.018)", "oklch(0.656 0.241 354.308)", "oklch(0.592 0.249 0.584)", "oklch(0.525 0.223 3.958)", "oklch(0.459 0.187 3.815)"],
      dark: ["oklch(0.823 0.12 346.018)", "oklch(0.656 0.241 354.308)", "oklch(0.592 0.249 0.584)", "oklch(0.525 0.223 3.958)", "oklch(0.459 0.187 3.815)"],
    },
  },
  {
    name: "Fuchsia",
    colors: {
      light: ["oklch(0.833 0.145 321.434)", "oklch(0.667 0.295 322.15)", "oklch(0.591 0.293 322.896)", "oklch(0.518 0.253 323.949)", "oklch(0.452 0.211 324.591)"],
      dark: ["oklch(0.833 0.145 321.434)", "oklch(0.667 0.295 322.15)", "oklch(0.591 0.293 322.896)", "oklch(0.518 0.253 323.949)", "oklch(0.452 0.211 324.591)"],
    },
  },
  {
    name: "Purple",
    colors: {
      light: ["oklch(0.827 0.119 306.383)", "oklch(0.627 0.265 303.9)", "oklch(0.558 0.288 302.321)", "oklch(0.496 0.265 301.924)", "oklch(0.438 0.218 303.724)"],
      dark: ["oklch(0.827 0.119 306.383)", "oklch(0.627 0.265 303.9)", "oklch(0.558 0.288 302.321)", "oklch(0.496 0.265 301.924)", "oklch(0.438 0.218 303.724)"],
    },
  },
  {
    name: "Violet",
    colors: {
      light: ["oklch(0.811 0.111 293.571)", "oklch(0.606 0.25 292.717)", "oklch(0.541 0.281 293.009)", "oklch(0.491 0.27 292.581)", "oklch(0.432 0.232 292.759)"],
      dark: ["oklch(0.811 0.111 293.571)", "oklch(0.606 0.25 292.717)", "oklch(0.541 0.281 293.009)", "oklch(0.491 0.27 292.581)", "oklch(0.432 0.232 292.759)"],
    },
  },
  {
    name: "Indigo",
    colors: {
      light: ["oklch(0.785 0.115 274.713)", "oklch(0.585 0.233 277.117)", "oklch(0.511 0.262 276.966)", "oklch(0.457 0.24 277.023)", "oklch(0.398 0.195 277.366)"],
      dark: ["oklch(0.785 0.115 274.713)", "oklch(0.585 0.233 277.117)", "oklch(0.511 0.262 276.966)", "oklch(0.457 0.24 277.023)", "oklch(0.398 0.195 277.366)"],
    },
  },
  {
    name: "Blue",
    colors: {
      light: ["oklch(0.809 0.105 251.813)", "oklch(0.623 0.214 259.815)", "oklch(0.546 0.245 262.881)", "oklch(0.488 0.243 264.376)", "oklch(0.424 0.199 265.638)"],
      dark: ["oklch(0.809 0.105 251.813)", "oklch(0.623 0.214 259.815)", "oklch(0.546 0.245 262.881)", "oklch(0.488 0.243 264.376)", "oklch(0.424 0.199 265.638)"],
    },
  },
  {
    name: "Sky",
    colors: {
      light: ["oklch(0.828 0.111 230.318)", "oklch(0.685 0.169 237.323)", "oklch(0.588 0.158 241.966)", "oklch(0.5 0.134 242.749)", "oklch(0.443 0.11 240.79)"],
      dark: ["oklch(0.828 0.111 230.318)", "oklch(0.685 0.169 237.323)", "oklch(0.588 0.158 241.966)", "oklch(0.5 0.134 242.749)", "oklch(0.443 0.11 240.79)"],
    },
  },
  {
    name: "Cyan",
    colors: {
      light: ["oklch(0.865 0.127 207.078)", "oklch(0.715 0.143 215.221)", "oklch(0.609 0.126 221.723)", "oklch(0.52 0.105 223.128)", "oklch(0.45 0.085 224.283)"],
      dark: ["oklch(0.865 0.127 207.078)", "oklch(0.715 0.143 215.221)", "oklch(0.609 0.126 221.723)", "oklch(0.52 0.105 223.128)", "oklch(0.45 0.085 224.283)"],
    },
  },
  {
    name: "Teal",
    colors: {
      light: ["oklch(0.855 0.138 181.071)", "oklch(0.704 0.14 182.503)", "oklch(0.6 0.118 184.704)", "oklch(0.511 0.096 186.391)", "oklch(0.437 0.078 188.216)"],
      dark: ["oklch(0.855 0.138 181.071)", "oklch(0.704 0.14 182.503)", "oklch(0.6 0.118 184.704)", "oklch(0.511 0.096 186.391)", "oklch(0.437 0.078 188.216)"],
    },
  },
  {
    name: "Emerald",
    colors: {
      light: ["oklch(0.845 0.143 164.978)", "oklch(0.696 0.17 162.48)", "oklch(0.596 0.145 163.225)", "oklch(0.508 0.118 165.612)", "oklch(0.432 0.095 166.913)"],
      dark: ["oklch(0.845 0.143 164.978)", "oklch(0.696 0.17 162.48)", "oklch(0.596 0.145 163.225)", "oklch(0.508 0.118 165.612)", "oklch(0.432 0.095 166.913)"],
    },
  },
  {
    name: "Green",
    colors: {
      light: ["oklch(0.871 0.15 154.449)", "oklch(0.723 0.219 149.579)", "oklch(0.627 0.194 149.214)", "oklch(0.527 0.154 150.069)", "oklch(0.448 0.119 151.328)"],
      dark: ["oklch(0.871 0.15 154.449)", "oklch(0.723 0.219 149.579)", "oklch(0.627 0.194 149.214)", "oklch(0.527 0.154 150.069)", "oklch(0.448 0.119 151.328)"],
    },
  },
  {
    name: "Lime",
    colors: {
      light: ["oklch(0.897 0.196 126.665)", "oklch(0.768 0.233 130.85)", "oklch(0.648 0.2 131.684)", "oklch(0.532 0.157 131.589)", "oklch(0.453 0.124 130.933)"],
      dark: ["oklch(0.897 0.196 126.665)", "oklch(0.768 0.233 130.85)", "oklch(0.648 0.2 131.684)", "oklch(0.532 0.157 131.589)", "oklch(0.453 0.124 130.933)"],
    },
  },
  {
    name: "Yellow",
    colors: {
      light: ["oklch(0.905 0.182 98.111)", "oklch(0.795 0.184 86.047)", "oklch(0.681 0.162 75.834)", "oklch(0.554 0.135 66.442)", "oklch(0.476 0.114 61.907)"],
      dark: ["oklch(0.905 0.182 98.111)", "oklch(0.795 0.184 86.047)", "oklch(0.681 0.162 75.834)", "oklch(0.554 0.135 66.442)", "oklch(0.476 0.114 61.907)"],
    },
  },
]
