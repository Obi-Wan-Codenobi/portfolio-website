import { expect, it } from "vitest";
import { duration } from "./duration";
import { botReasons, parseReport } from "./signal-report";

const signals = { webdriver: false, noLanguages: false, softwareRenderer: false, noWindow: false };
const report = {
  view: "0b0e7a52-3c53-4c5e-9d3e-3f0f6a0a1b2c",
  session: "5d0c2f6e-1111-4222-8333-944455556666",
  path: "/about",
  fingerprint: "a".repeat(64),
  engagedMs: 1200,
  scrollDepth: 40,
  interacted: true,
  referrer: "https://example.com/",
  signals,
};

it("keeps a well-formed report", () => {
  expect(parseReport(report)).toEqual(report);
});

it("refuses malformed reports", () => {
  const bad = [
    null,
    "text",
    [],
    { ...report, view: "1" },
    { ...report, session: undefined },
    { ...report, path: "https://elsewhere.example" },
    { ...report, path: `/${"x".repeat(200)}` },
    { ...report, fingerprint: "zz" },
    { ...report, engagedMs: "9" },
    { ...report, scrollDepth: NaN },
    { ...report, signals: null },
  ];
  for (const input of bad) expect(parseReport(input)).toBeNull();
});

it("clamps numbers and distrusts loose types", () => {
  const parsed = parseReport({ ...report, engagedMs: 1e12, scrollDepth: -5, interacted: "yes", referrer: 7 });
  expect(parsed).toMatchObject({ engagedMs: 86_400_000, scrollDepth: 0, interacted: false, referrer: "" });
});

it("explains why a visitor looks like a bot", () => {
  expect(botReasons(false, signals)).toEqual([]);
  expect(botReasons(false, { ...signals, softwareRenderer: true })).toEqual([]);
  expect(botReasons(false, { ...signals, softwareRenderer: true, noWindow: true })).toEqual(["no real screen"]);
  expect(botReasons(true, { ...signals, webdriver: true, noLanguages: true })).toEqual([
    "says it is a bot",
    "remote controlled",
    "no languages set",
  ]);
});

it("writes durations", () => {
  expect([0, 4400, 59_700, 125_000, 3_720_000].map(duration)).toEqual(["0s", "4s", "1m 0s", "2m 5s", "1h 2m"]);
});
