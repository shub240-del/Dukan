/**
 * Chart palette.
 *
 * The brand colours (#16382C forest, #E86932 saffron) are display colours,
 * not data colours. Run through the accessibility checks they fail twice
 * over: forest-800 sits below the lightness band and both it and forest-500
 * fall under the chroma floor, so as adjacent series fills they read as grey.
 *
 * These four are the brand family re-stepped until every check passed:
 * lightness band, chroma floor, colour-vision-deficiency separation
 * (worst adjacent pair ΔE 9.4 protan), normal-vision separation (ΔE 25.4),
 * and >= 3:1 contrast against the sand surface.
 *
 * Assigned in FIXED order and never cycled. A fifth series folds into
 * "Other" rather than inventing a hue.
 */

export const CHART_SERIES = [
  "#1E8F62", // green  — the shop's own activity
  "#D4571F", // orange — incoming / calls
  "#4E7DC4", // blue   — extension hue, series 3 only
  "#A8392B", // red    — extension hue, series 4 only
] as const;

/** Recessive ink for grids, axes and labels. Never a series colour. */
export const CHART_INK = {
  grid: "#DDD5C7",
  axis: "#667168",
  label: "#667168",
} as const;

/** Reserved status colours. Never reused as "series 5". */
export const CHART_STATUS = {
  good: "#2E7D5B",
  warning: "#C58B32",
  critical: "#B84B3D",
} as const;
