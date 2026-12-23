import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "studio";
export const SESSION_SECONDS = 60 * 60 * 24 * 30;

type Keys = { password: string; secret: string };

const digest = (value: string) => createHash("sha256").update(value).digest();

const sign = (expires: string, { password, secret }: Keys) =>
  createHmac("sha256", `${secret}:${password}`).update(`session:${expires}`).digest("hex");

export const passwordMatches = (attempt: string, { password }: Keys) =>
  timingSafeEqual(digest(attempt), digest(password));

export function createSession(keys: Keys, now = Date.now()): string {
  const expires = String(now + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires, keys)}`;
}

export function sessionIsValid(token: string | undefined, keys: Keys, now = Date.now()): boolean {
  const [expires, signature] = token?.split(".") ?? [];
  if (!expires || !signature) return false;
  return timingSafeEqual(digest(signature), digest(sign(expires, keys))) && Number(expires) > now;
}
