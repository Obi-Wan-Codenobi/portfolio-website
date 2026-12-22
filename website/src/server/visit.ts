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

export const clientIp = (headers: Headers) =>
  headers.get("cf-connecting-ip") ?? headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";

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
