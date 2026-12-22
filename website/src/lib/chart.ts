export const MAX_SERIES = 8;

export function niceTicks(max: number): number[] {
  const rough = Math.max(max, 1) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, power * ([1, 2, 5, 10].find((factor) => factor * power >= rough) ?? 10));
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}

export const compact = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);

export const shortDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function toSeries(rows: { name: string; values: number[] }[]) {
  const shown = rows.length > MAX_SERIES ? rows.slice(0, MAX_SERIES - 1) : rows;
  const series = shown.map((row, index) => ({ ...row, slot: index + 1 }));
  const rest = rows.slice(shown.length);
  if (!rest.length) return series;
  const values = rest[0].values.map((_, day) => rest.reduce((sum, row) => sum + row.values[day], 0));
  return [...series, { name: `${rest.length} others`, values, slot: MAX_SERIES }];
}
