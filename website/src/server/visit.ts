import { createHmac } from "node:crypto";
import { isbot } from "isbot";
import { browserName, deviceKind } from "@/lib/visitor";

export type Visit = {
  network: string;
  bot: boolean;
  referrer: string | null;
  country: string | null;
  device: string;
  browser: string;
};

export const clientIp = (headers: Headers) => headers.get("cf-connecting-ip")?.trim() || "unknown";

function ipv6Prefix(address: string): string | null {
  const [head, tail, ...rest] = address.toLowerCase().split("::");
  if (rest.length > 0) return null;
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  if (right.at(-1)?.includes(".") || left.at(-1)?.includes(".")) return null;
  const missing = 8 - left.length - right.length;
  if (tail === undefined ? missing !== 0 : missing < 1) return null;
  const groups = [...left, ...Array(Math.max(0, missing)).fill("0"), ...right];
  if (!groups.every((group) => /^[0-9a-f]{1,4}$/.test(group))) return null;
  return `${groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

export function rateKey(headers: Headers): string {
  const ip = clientIp(headers);
  const mapped = ip.match(/^::ffff:(\d{1,3}(\.\d{1,3}){3})$/i);
  if (mapped) return mapped[1];
  return ip.includes(":") ? (ipv6Prefix(ip) ?? ip) : ip;
}

export function referrerHost(value: string | null | undefined): string | null {
  if (!value || !URL.canParse(value)) return null;
  return new URL(value).hostname.replace(/^www\./, "").slice(0, 200) || null;
}

export function externalReferrer(value: string, ownHost: string | null): string | null {
  const from = referrerHost(value);
  return from === referrerHost(`https://${ownHost}`) ? null : from;
}

const hash = (value: string, secret: string) =>
  createHmac("sha256", secret).update(value).digest("hex").slice(0, 32);

export const visitorId = (fingerprint: string, headers: Headers, secret: string) =>
  hash(`visitor:${clientIp(headers)}|${fingerprint}`, secret);

export function readVisit(headers: Headers, secret: string): Visit {
  const userAgent = headers.get("user-agent") ?? "";
  const country = headers.get("cf-ipcountry");
  return {
    network: hash(`network:${clientIp(headers)}|${userAgent}`, secret),
    bot: !userAgent || isbot(userAgent),
    referrer: referrerHost(headers.get("referer")),
    country: country && /^[A-Z]{2}$/.test(country) && country !== "XX" ? country : null,
    device: deviceKind(userAgent),
    browser: browserName(userAgent),
  };
}
