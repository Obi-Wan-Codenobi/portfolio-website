import type { NextRequest } from "next/server";
import { parseFeedbackQuery } from "@/lib/feedback";
import { studioConfig } from "@/server/config";
import { feedbackReport } from "@/server/feedback";
import { createRateLimit } from "@/server/rate-limit";
import { bearerMatches } from "@/server/tokens";
import { VIDEOS } from "@/server/videos";
import { clientIp } from "@/server/visit";

const HEADERS = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };
const mayFail = createRateLimit(20, 15 * 60 * 1000);

const reply = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  body === undefined
    ? new Response(null, { status, headers: { ...HEADERS, ...headers } })
    : Response.json(body, { status, headers: { ...HEADERS, ...headers } });

export async function GET(request: NextRequest) {
  const token = studioConfig()?.apiToken;
  if (!token) return reply(404);
  const ip = clientIp(request.headers);
  if (!bearerMatches(request.headers.get("authorization"), token)) {
    return mayFail(ip) ? reply(401, undefined, { "WWW-Authenticate": "Bearer" }) : reply(429);
  }

  const query = parseFeedbackQuery(request.nextUrl.searchParams);
  if ("error" in query) return reply(400, { error: query.error });
  const videos = VIDEOS.filter(({ slug }) => query.video === undefined || slug === query.video);
  try {
    return reply(200, await feedbackReport(videos, query));
  } catch (error) {
    console.error("Could not read video feedback", error);
    return reply(503);
  }
}
