import { describe, expect, it } from "vitest";
import { ago, EXPIRY_CHOICES, expiresIn, expiryFor, guestName, parseComment, parseFeedbackQuery, timestamp } from "./feedback";

describe("share link expiry", () => {
  const now = Date.UTC(2026, 0, 1);

  it("offers 1 hour, 6 hours, 1 day and forever", () => {
    expect(EXPIRY_CHOICES.map(({ label }) => label)).toEqual(["1 hour", "6 hours", "1 day", "Forever"]);
    expect(expiryFor("1h", now)).toEqual(new Date(now + 3600_000));
    expect(expiryFor("6h", now)).toEqual(new Date(now + 6 * 3600_000));
    expect(expiryFor("1d", now)).toEqual(new Date(now + 24 * 3600_000));
    expect(expiryFor("forever", now)).toBeNull();
  });

  it("refuses anything else", () => {
    for (const choice of ["", "2h", "FOREVER", null, undefined, 3600, {}]) expect(expiryFor(choice, now)).toBeUndefined();
  });

  it("describes when a link runs out", () => {
    expect(expiresIn(null, now)).toBe("Never expires");
    expect(expiresIn(new Date(now + 59 * 60_000).toISOString(), now)).toBe("Expires in 59m");
    expect(expiresIn(new Date(now + 6 * 3600_000).toISOString(), now)).toBe("Expires in 6h");
    expect(expiresIn(new Date(now + 24 * 3600_000).toISOString(), now)).toBe("Expires in 1d");
  });
});

describe("comments", () => {
  it("keeps the text, a name, and the moment it was written at", () => {
    expect(parseComment({ body: "  Love the ending  ", name: " Ada ", atSeconds: 12.44 }, 28.8)).toEqual({
      body: "Love the ending",
      author: "Ada",
      atSeconds: 12.4,
    });
  });

  it("calls nameless commenters Guest and squashes long names", () => {
    expect(parseComment({ body: "hi" }, 28)).toMatchObject({ author: "Guest", atSeconds: null });
    expect(parseComment({ body: "hi", name: "   " }, 28)).toMatchObject({ author: "Guest" });
    expect(parseComment({ body: "hi", name: `a  b${"c".repeat(80)}` }, 28)).toMatchObject({
      author: `a b${"c".repeat(37)}`,
    });
  });

  it("allows 500 characters and no more", () => {
    expect(parseComment({ body: "x".repeat(500) }, 28)).toMatchObject({ body: "x".repeat(500) });
    expect(parseComment({ body: "x".repeat(501) }, 28)).toEqual({ error: "Keep it under 500 characters." });
  });

  it("refuses empty or non-text comments", () => {
    for (const body of ["", "   ", "\u0000\u0007", 42, null, undefined, ["hi"]]) {
      expect(parseComment({ body }, 28)).toEqual({ error: "Write something first." });
    }
  });

  it("keeps line breaks but strips control characters", () => {
    expect(parseComment({ body: "a\nb\u0000c\u001b" }, 28)).toMatchObject({ body: "a\nbc" });
  });

  it("strips invisible and direction-changing characters", () => {
    const sneaky = "a\u202eb\u2066c\u2069d\u200be\u200df\u2060g\ufeffh\u2028i\u2029j\u0085k\u009fl\tm\r\nn";
    expect(parseComment({ body: sneaky }, 28)).toMatchObject({ body: "abcdefghijklm\nn" });
    expect(parseComment({ body: "\u200b\u202e\ufeff" }, 28)).toEqual({ error: "Write something first." });
    expect(parseComment({ body: "hi", name: "Ad\u202ea" }, 28)).toMatchObject({ author: "Ada" });
  });

  it("will not let a guest pass as the owner, Claude or the system", () => {
    for (const name of ["Kodenobi", "kodenobi", " KODENOBI ", "Kode\u200bnobi", "Claude", "SYSTEM", "Owner", "creator", "Cre-ator!"]) {
      expect(guestName(name)).toBe("Guest");
    }
    for (const name of ["Claudette", "Kodenobi fan", "Ada"]) expect(guestName(name)).toBe(name);
  });

  it("drops a playback time that is not inside the video", () => {
    for (const atSeconds of [-1, 40, Number.NaN, Infinity, "12", null]) {
      expect(parseComment({ body: "hi", atSeconds }, 28.8)).toMatchObject({ atSeconds: null });
    }
    expect(parseComment({ body: "hi", atSeconds: 0 }, 28.8)).toMatchObject({ atSeconds: 0 });
  });
});

describe("formatting", () => {
  it("shows playback times as m:ss", () => {
    expect(timestamp(0)).toBe("0:00");
    expect(timestamp(12.9)).toBe("0:12");
    expect(timestamp(75)).toBe("1:15");
  });

  it("shows how long ago something was posted", () => {
    const now = Date.UTC(2026, 0, 2);
    expect(ago(new Date(now - 5_000).toISOString(), now)).toBe("now");
    expect(ago(new Date(now - 5 * 60_000).toISOString(), now)).toBe("5m");
    expect(ago(new Date(now - 3 * 3600_000).toISOString(), now)).toBe("3h");
    expect(ago(new Date(now - 26 * 3600_000).toISOString(), now)).toBe("1d");
  });
});

describe("feedback query", () => {
  const parse = (query: string) => parseFeedbackQuery(new URLSearchParams(query));

  it("reads an optional video and since time", () => {
    expect(parse("")).toEqual({});
    expect(parse("video=lake-nyos&since=2026-12-30T10:00:00Z")).toEqual({
      video: "lake-nyos",
      since: new Date("2026-12-30T10:00:00Z"),
    });
    expect(parse("since=2026-12-30T10:00:00+02:00")).toEqual({ since: new Date("2026-12-30T08:00:00Z") });
  });

  it("refuses a since that is not an ISO 8601 time with a zone", () => {
    for (const since of ["yesterday", "1767088800", "2026-13-45T00:00Z", "Dec 30 2026", "2026-12-30", "2026-12-30T10:00:00"]) {
      expect(parse(`since=${encodeURIComponent(since)}`)).toEqual({
        error: "since must be an ISO 8601 time with Z or an offset",
      });
    }
  });
});
