import { describe, expect, it, vi } from "vitest";
import { readConfig } from "./config";
import { createRateLimit } from "./rate-limit";
import { createSession, passwordMatches, SESSION_SECONDS, sessionIsValid } from "./session";
import { clientIp, externalReferrer, rateKey, readVisit, visitorId } from "./visit";

const keys = { password: "correct horse", secret: "s".repeat(32) };

describe("config", () => {
  const env = { DATABASE_URL: "postgres://x", STUDIO_PASSWORD: "long enough pw", STUDIO_SECRET: "s".repeat(32) };

  it("needs every value, and strong ones", () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(readConfig(env)).toMatchObject({ databaseUrl: "postgres://x", timeZone: "America/Chicago" });
    expect(readConfig({})).toBeNull();
    expect(readConfig({ ...env, STUDIO_PASSWORD: "short" })).toBeNull();
    expect(readConfig({ ...env, STUDIO_SECRET: "short" })).toBeNull();
    complain.mockRestore();
  });

  it("turns the API on only with a long enough token, and keeps the studio on without one", () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(readConfig(env)?.apiToken).toBeNull();
    expect(readConfig({ ...env, STUDIO_API_TOKEN: "a".repeat(31) })?.apiToken).toBeNull();
    expect(readConfig({ ...env, STUDIO_API_TOKEN: "a".repeat(32) })?.apiToken).toBe("a".repeat(32));
    expect(readConfig({ STUDIO_API_TOKEN: "a".repeat(32) })).toBeNull();
    complain.mockRestore();
  });
});

describe("sessions", () => {
  it("accepts its own token until it expires", () => {
    const token = createSession(keys, 1000);
    expect(sessionIsValid(token, keys, 2000)).toBe(true);
    expect(sessionIsValid(token, keys, 1000 + SESSION_SECONDS * 1000)).toBe(false);
  });

  it("rejects forged, altered and missing tokens, and any token after a password change", () => {
    const token = createSession(keys);
    const [expires, signature] = token.split(".");
    expect(sessionIsValid(undefined, keys)).toBe(false);
    expect(sessionIsValid("nonsense", keys)).toBe(false);
    expect(sessionIsValid(`${Number(expires) + 1}.${signature}`, keys)).toBe(false);
    expect(sessionIsValid(token, { ...keys, password: "changed" })).toBe(false);
  });

  it("compares passwords", () => {
    expect(passwordMatches("correct horse", keys)).toBe(true);
    expect(passwordMatches("correct", keys)).toBe(false);
  });
});

it("rate limits per key and forgets after the window", () => {
  const allow = createRateLimit(2, 1000);
  expect([allow("a", 0), allow("a", 1), allow("a", 2), allow("b", 2), allow("a", 1000)]).toEqual([
    true,
    true,
    false,
    true,
    true,
  ]);
});

describe("visits", () => {
  const iPhone =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
  const visit = (headers: Record<string, string>) => readVisit(new Headers(headers), keys.secret);

  it("describes a person without keeping their address", () => {
    const seen = visit({
      "user-agent": iPhone,
      "cf-connecting-ip": "203.0.113.9",
      "cf-ipcountry": "US",
      referer: "https://www.linkedin.com/feed?secret=1",
    });
    expect(seen).toMatchObject({ bot: false, referrer: "linkedin.com", country: "US", device: "Phone", browser: "Safari" });
    expect(JSON.stringify(seen)).not.toContain("203.0.113.9");
  });

  it("spots declared bots and blank user agents", () => {
    expect(visit({ "user-agent": "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)" }).bot).toBe(true);
    expect(visit({}).bot).toBe(true);
  });
});

it("recognises a returning visitor by browser and address", () => {
  const from = (ip: string) => new Headers({ "cf-connecting-ip": ip });
  const id = visitorId("print", from("203.0.113.1"), keys.secret);
  expect(id).toBe(visitorId("print", from("203.0.113.1"), keys.secret));
  expect(id).not.toBe(visitorId("other", from("203.0.113.1"), keys.secret));
  expect(id).not.toBe(visitorId("print", from("203.0.113.2"), keys.secret));
  expect(id).not.toContain("203.0.113.1");
});

it("only counts other sites as referrers", () => {
  expect(externalReferrer("https://www.kadesingleton.com/about", "kadesingleton.com")).toBeNull();
  expect(externalReferrer("http://localhost:3000/", "localhost:3000")).toBeNull();
  expect(externalReferrer("https://www.linkedin.com/in/x", "kadesingleton.com")).toBe("linkedin.com");
  expect(externalReferrer("", "kadesingleton.com")).toBeNull();
});

describe("rate limit keys", () => {
  const key = (headers: Record<string, string>) => rateKey(new Headers(headers));

  it("trust only Cloudflare's client address, never a forwarded header", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.7" }))).toBe("unknown");
    expect(key({ "x-forwarded-for": "203.0.113.7", "cf-connecting-ip": "198.51.100.2" })).toBe("198.51.100.2");
    expect(key({})).toBe("unknown");
  });

  it("group an IPv6 network by its /64", () => {
    expect(key({ "cf-connecting-ip": "2001:db8:1:2:aaaa::1" })).toBe("2001:db8:1:2::/64");
    expect(key({ "cf-connecting-ip": "2001:DB8:1:2:ffff:ffff:ffff:ffff" })).toBe("2001:db8:1:2::/64");
    expect(key({ "cf-connecting-ip": "2001:db8::5" })).toBe("2001:db8:0:0::/64");
    expect(key({ "cf-connecting-ip": "2001:0db8:0001:0002:0:0:0:1" })).toBe("2001:db8:1:2::/64");
    expect(key({ "cf-connecting-ip": "::ffff:203.0.113.4" })).toBe("203.0.113.4");
    expect(key({ "cf-connecting-ip": "203.0.113.4" })).toBe("203.0.113.4");
  });
});
