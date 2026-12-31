import { expect, it } from "vitest";
import { parseByteRange } from "./byte-range";

it("reads closed, open and suffix byte ranges, clamped to the file", () => {
  expect(parseByteRange("bytes=0-1", 1000)).toEqual({ start: 0, end: 1 });
  expect(parseByteRange("bytes=500-", 1000)).toEqual({ start: 500, end: 999 });
  expect(parseByteRange("bytes=900-5000", 1000)).toEqual({ start: 900, end: 999 });
  expect(parseByteRange("bytes=-100", 1000)).toEqual({ start: 900, end: 999 });
  expect(parseByteRange("bytes=-5000", 1000)).toEqual({ start: 0, end: 999 });
});

it("ignores missing, malformed and multi-part ranges, so the whole file is sent", () => {
  for (const header of [null, "", "bytes=-", "bytes=5-1", "items=0-1", "bytes=0-1,5-9", "bytes=a-b", "bytes= 1-2"]) {
    expect(parseByteRange(header, 1000)).toBeNull();
  }
});

it("refuses ranges past the end of the file", () => {
  expect(parseByteRange("bytes=1000-", 1000)).toBe("unsatisfiable");
  expect(parseByteRange("bytes=2000-3000", 1000)).toBe("unsatisfiable");
  expect(parseByteRange("bytes=-0", 1000)).toBe("unsatisfiable");
});
