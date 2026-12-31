import type { NextRequest } from "next/server";
import { studioConfig } from "@/server/config";
import { findShare } from "@/server/feedback";
import { isShareToken } from "@/server/tokens";
import { serveMedia } from "@/server/videos";

const GONE = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };

export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string; file: string }> }) {
  const { token, file } = await params;
  if (!studioConfig() || !isShareToken(token)) return new Response(null, { status: 404, headers: GONE });
  const share = await findShare(token);
  if (!share || (file !== `${share.video}.mp4` && file !== `${share.video}.jpg`)) {
    return new Response(null, { status: 404, headers: GONE });
  }
  return serveMedia(file, request.headers.get("range"), { cache: "private, no-store" });
}
