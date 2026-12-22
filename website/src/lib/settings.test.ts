import { describe, expect, it } from "vitest";
import { DEFAULTS, next, parseSettings, PHOSPHORS } from "./settings";

describe("settings", () => {
  it("falls back to the defaults for missing, broken or unknown values", () => {
    expect(parseSettings(null)).toEqual(DEFAULTS);
    expect(parseSettings("{nope")).toEqual(DEFAULTS);
    expect(parseSettings('{"phosphor":"purple","volume":"low"}')).toEqual({ ...DEFAULTS, volume: "low" });
  });

  it("cycles through the options", () => {
    expect(PHOSPHORS.map((option) => next(PHOSPHORS, option))).toEqual(["amber", "white", "green"]);
  });
});
