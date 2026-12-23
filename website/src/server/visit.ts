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

export function readVisit(headers: Headers, secret: string): Visit {
  const userAgent = headers.get("user-agent") ?? "";
  const country = headers.get("cf-ipcountry");
  return {
    network: createHmac("sha256", secret)
      .update(`network:${clientIp(headers)}|${userAgent}`)
      .digest("hex")
      .slice(0, 32),
    bot: !userAgent || isbot(userAgent),
    referrer: referrerHost(headers.get("referer")),
    country: country && /^[A-Z]{2}$/.test(country) && country !== "XX" ? country : null,
    device: deviceKind(userAgent),
    browser: browserName(userAgent),
  };
}
