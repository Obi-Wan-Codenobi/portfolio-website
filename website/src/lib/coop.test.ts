import { describe, expect, it } from "vitest";
import { createCoop, stepCoop, throwFeed, visibleYard, YARD, type Coop } from "./coop";

function run(coop: Coop, seconds: number, random: () => number) {
  for (let t = 0; t < seconds; t += 1 / 30) coop = stepCoop(coop, 1 / 30, random);
  return coop;
}

function seeded() {
  let seed = 7;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

describe("coop", () => {
  it("keeps three hens inside the yard", () => {
    const { hens } = run(createCoop(), 120, seeded());
    expect(hens).toHaveLength(3);
    for (const hen of hens) {
      expect(hen.x).toBeGreaterThanOrEqual(0);
      expect(hen.x).toBeLessThanOrEqual(YARD.width);
      expect(hen.y).toBeGreaterThanOrEqual(YARD.top);
      expect(hen.y).toBeLessThanOrEqual(YARD.bottom);
    }
  });

  it("eats all the feed without the hens standing inside each other", () => {
    const random = seeded();
    const fed = throwFeed(createCoop(), 130, 110, random);
    expect(fed.feed.length).toBeGreaterThan(0);
    const { hens, feed } = run(fed, 20, random);
    expect(feed).toHaveLength(0);
    for (const hen of hens) {
      for (const other of hens) {
        if (hen === other) continue;
        expect(Math.abs(hen.x - other.x) > 8 || Math.abs(hen.y - other.y) > 5).toBe(true);
      }
    }
  });

  it("maps a cropped phone screen onto the yard", () => {
    const view = visibleYard(360, 500);
    expect(view.top).toBeCloseTo(0);
    expect(view.left).toBeGreaterThan(0);
    expect(view.left + view.width).toBeLessThan(YARD.width);
  });
});
