import { expect, it } from "vitest";
import { niceTicks, toSeries } from "./chart";

it.each([
  [0, [0, 1]],
  [3, [0, 1, 2, 3]],
  [17, [0, 5, 10, 15, 20]],
  [1000, [0, 500, 1000]],
])("picks whole, round ticks that cover %i", (max, ticks) => expect(niceTicks(max)).toEqual(ticks));

it("folds everything past the eighth color into one series", () => {
  const rows = Array.from({ length: 10 }, (_, index) => ({ name: `link ${index}`, values: [index, 1] }));
  const series = toSeries(rows);
  expect(series).toHaveLength(8);
  expect(series[7]).toEqual({ name: "3 others", values: [24, 3], slot: 8 });
  expect(toSeries(rows.slice(0, 8)).at(-1)?.name).toBe("link 7");
});
