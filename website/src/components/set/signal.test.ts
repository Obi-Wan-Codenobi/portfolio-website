import { expect, it } from "vitest";
import { addStain, MAX_STAINS, type Stain } from "./signal";

it("keeps only the most recent stains the shader can draw", () => {
  let stains: Stain[] = [];
  for (let x = 0; x < MAX_STAINS + 3; x++) stains = addStain(stains, { x, y: 0 });
  expect(stains).toHaveLength(MAX_STAINS);
  expect(stains[0].x).toBe(3);
});
