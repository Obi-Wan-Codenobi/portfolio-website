import type { NextRequest } from "next/server";
import { isOwner } from "@/server/owner";
import { serveMedia } from "@/server/videos";

export async function GET(request: NextRequest, { params }: { params: Promise<{ file: string }> }) {
  if (!(await isOwner())) return new Response(null, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  const download = request.nextUrl.searchParams.get("download") === "1";
  return serveMedia((await params).file, request.headers.get("range"), { download });
}
