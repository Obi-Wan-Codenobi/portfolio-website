export type SignalReport = {
  view: string;
  session: string;
  path: string;
  fingerprint: string;
  engagedMs: number;
  scrollDepth: number;
  interacted: boolean;
  referrer: string;
  signals: BrowserSignals;
};

export type BrowserSignals = {
  webdriver: boolean;
  noLanguages: boolean;
  softwareRenderer: boolean;
  noWindow: boolean;
};

const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;
const DAY_MS = 86_400_000;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, Math.round(value)));

export function parseReport(input: unknown): SignalReport | null {
  if (!isRecord(input) || !isRecord(input.signals)) return null;
  const { view, session, path, fingerprint, engagedMs, scrollDepth, interacted, referrer, signals } = input;
  if (typeof view !== "string" || !UUID.test(view)) return null;
  if (typeof session !== "string" || !UUID.test(session)) return null;
  if (typeof path !== "string" || !path.startsWith("/") || path.length > 200) return null;
  if (typeof fingerprint !== "string" || !/^[\da-f]{64}$/.test(fingerprint)) return null;
  if (!Number.isFinite(engagedMs) || !Number.isFinite(scrollDepth)) return null;
  return {
    view,
    session,
    path,
    fingerprint,
    engagedMs: clamp(engagedMs as number, DAY_MS),
    scrollDepth: clamp(scrollDepth as number, 100),
    interacted: interacted === true,
    referrer: typeof referrer === "string" ? referrer.slice(0, 2048) : "",
    signals: {
      webdriver: signals.webdriver === true,
      noLanguages: signals.noLanguages === true,
      softwareRenderer: signals.softwareRenderer === true,
      noWindow: signals.noWindow === true,
    },
  };
}

export function botReasons(declaredBot: boolean, signals: BrowserSignals): string[] {
  const reasons: string[] = [];
  if (declaredBot) reasons.push("says it is a bot");
  if (signals.webdriver) reasons.push("remote controlled");
  if (signals.noLanguages) reasons.push("no languages set");
  if (signals.softwareRenderer && signals.noWindow) reasons.push("no real screen");
  return reasons;
}
