import { describe, expect, it } from "vitest";
import { bearerMatches, guestLiker, hashShareToken, isShareToken, newGuestId, newShareToken } from "./tokens";

describe("share tokens", () => {
  it("are 32 random bytes in base64url", () => {
    const token = newShareToken();
    expect(Buffer.from(token, "base64url")).toHaveLength(32);
    expect(isShareToken(token)).toBe(true);
    expect(newShareToken()).not.toBe(token);
  });

  it("are stored only as a SHA-256 hash", () => {
    const token = newShareToken();
    const hash = hashShareToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(hashShareToken(token));
    expect(hash).not.toContain(token);
    expect(hashShareToken(newShareToken())).not.toBe(hash);
  });

  it("must look like a token before anything is looked up", () => {
    for (const value of ["", "short", `${"a".repeat(42)}=`, `${"a".repeat(42)}/`, "a".repeat(44), undefined, 1]) {
      expect(isShareToken(value)).toBe(false);
    }
  });
});

describe("guests", () => {
  const secret = "g".repeat(32);

  it("are known by a keyed hash of their cookie, never the cookie itself", () => {
    const id = newGuestId();
    const liker = guestLiker(id, secret);
    expect(liker).toMatch(/^guest:[0-9a-f]{32}$/);
    expect(liker).toBe(guestLiker(id, secret));
    expect(liker).not.toContain(id);
    expect(guestLiker(id, "h".repeat(32))).not.toBe(liker);
  });

  it("without a well-formed cookie are anonymous", () => {
    for (const cookie of [undefined, "", "owner", "x".repeat(200)]) expect(guestLiker(cookie, secret)).toBeNull();
  });
});

describe("API bearer token", () => {
  const token = "t".repeat(40);

  it("matches only the exact token", () => {
    expect(bearerMatches(`Bearer ${token}`, token)).toBe(true);
    expect(bearerMatches(`bearer ${token}`, token)).toBe(true);
    for (const header of [null, "", token, `Bearer ${token}x`, `Bearer ${token.slice(1)}`, `Basic ${token}`, "Bearer "]) {
      expect(bearerMatches(header, token)).toBe(false);
    }
  });
});
