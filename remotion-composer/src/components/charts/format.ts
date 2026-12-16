// Number formatting for the chart components.
//
// A KPI keeps the precision it was written with. Rounding the count-up to an integer
// showed 1.76 as "2", and remotion's spring settles at 0.9999999999999998, so 12.5
// stayed at "12" on every frame.

/** Decimal places a value is written with; 20 is the limit of toFixed. */
export const decimalsOf = (n: number): number => {
  if (!Number.isFinite(n) || Number.isInteger(n)) return 0;
  const [mantissa, exponent] = String(n).split("e");
  const fraction = (mantissa.split(".")[1] ?? "").length;
  return Math.min(Math.max(fraction - Number(exponent ?? 0), 0), 20);
};

/** KPI counter at `progress` (0..1). Scale and digits come from the target, so they never jump. */
export function formatKpiValue(target: number, progress: number, locale?: string): string {
  const decimals = decimalsOf(target);
  const factor = 10 ** decimals;
  const current = Math.round(target * progress * factor) / factor;
  if (locale) return formatLocaleNumber(current, locale, { decimals, scaleOf: target });
  if (target >= 1_000_000) return `${(current / 1_000_000).toFixed(1)}M`;
  if (target >= 1_000) return `${(current / 1_000).toFixed(1)}K`;
  return current.toFixed(decimals);
}

/** Size of a percentage change: at least one decimal ("12.0"), more when it is written with more. */
export function formatKpiChange(change: number, locale?: string): string {
  const decimals = Math.max(decimalsOf(change), 1);
  if (locale) return formatLocaleNumber(Math.abs(change), locale, { decimals });
  return Math.abs(change).toFixed(decimals);
}

/**
 * A number with the separators and digits of a BCP 47 locale: "14.000" and "0,99" for "es".
 * Thousands are written out; from a million on it is "2,5M", so labels still fit.
 * `scaleOf` decides that scale for a value that is still counting up.
 */
export function formatLocaleNumber(
  n: number,
  locale: string,
  options: { decimals?: number; scaleOf?: number; useGrouping?: false } = {}
): string {
  const { decimals = decimalsOf(n), scaleOf = n, useGrouping } = options;
  const inMillions = Math.abs(scaleOf) >= 1_000_000;
  const digits = inMillions ? 1 : decimals;
  // Rounding first and adding 0 turns -0, which Intl would print as "-0", into 0.
  const rounded = Number((inMillions ? n / 1_000_000 : n).toFixed(digits)) + 0;
  // "en-US" is for locales Intl has no data for; otherwise the machine's own would be used.
  const text = new Intl.NumberFormat([locale, "en-US"], {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping,
  }).format(rounded);
  return inMillions ? `${text}M` : text;
}

/** Axis tick: one decimal at most. x values can be years, so they go without grouping. */
export const formatLocaleTick = (n: number, locale: string, useGrouping?: false): string =>
  formatLocaleNumber(Math.round(n * 10) / 10, locale, { useGrouping });
