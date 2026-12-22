import type { NextRequest } from "next/server";
import { botReasons, parseReport } from "@/lib/signal-report";
import { studioConfig } from "@/server/config";
import { isOwner } from "@/server/owner";
import { createRateLimit } from "@/server/rate-limit";
import { recordView } from "@/server/views";
import { clientIp, externalReferrer, readVisit, visitorId } from "@/server/visit";

const MAX_BODY = 4096;
const mayReport = createRateLimit(120, 60_000);

const done = (status = 204) => new Response(null, { status });

const isSameSite = (request: NextRequest) => {
  const origin = request.headers.get("origin");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === request.headers.get("host");
};

export async function POST(request: NextRequest) {
  const config = studioConfig();
  if (!config || request.headers.get("sec-gpc") === "1") return done();
  if (!isSameSite(request)) return done(403);
  if (!mayReport(clientIp(request.headers))) return done(429);
  if (Number(request.headers.get("content-length") ?? Infinity) > MAX_BODY) return done(413);

  let report;
  try {
    report = parseReport(await request.json());
  } catch {}
  if (!report) return done(400);
  if (await isOwner()) return done();

  const { bot, ...visit } = readVisit(request.headers, config.secret);
  try {
    await recordView(report, {
      ...visit,
      visitor: visitorId(report.fingerprint, request.headers, config.secret),
      botReasons: botReasons(bot, report.signals),
      referrer: externalReferrer(report.referrer, request.headers.get("host")),
    });
  } catch (error) {
    console.error("Could not record a page view", error);
    return done(503);
  }
  return done();
}
