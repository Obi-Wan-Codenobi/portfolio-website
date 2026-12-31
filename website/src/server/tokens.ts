import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const TOKEN_BYTES = 32;
const TOKEN_SHAPE = /^[A-Za-z0-9_-]{43}$/;

export const newShareToken = () => randomBytes(TOKEN_BYTES).toString("base64url");

export const isShareToken = (value: unknown): value is string => typeof value === "string" && TOKEN_SHAPE.test(value);

export const hashShareToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const GUEST_COOKIE = "spool_guest";

export const newGuestId = () => randomBytes(16).toString("base64url");

export const guestLiker = (cookie: string | undefined, secret: string) =>
  cookie && /^[A-Za-z0-9_-]{22}$/.test(cookie)
    ? `guest:${createHmac("sha256", secret).update(`guest:${cookie}`).digest("hex").slice(0, 32)}`
    : null;

const digest = (value: string) => createHash("sha256").update(value).digest();

export function bearerMatches(header: string | null, token: string): boolean {
  const given = header?.match(/^Bearer\s+(\S+)$/i)?.[1] ?? "";
  return timingSafeEqual(digest(given), digest(token));
}
