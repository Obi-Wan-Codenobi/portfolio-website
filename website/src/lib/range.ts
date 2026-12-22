export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];

export const parseRange = (value: unknown): Range => RANGES.find((range) => String(range) === value) ?? 30;
