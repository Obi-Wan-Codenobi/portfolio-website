import { after, NextResponse, type NextRequest } from "next/server";
import { studioConfig } from "@/server/config";
import { findActiveLink, recordClick } from "@/server/links";
import { readVisit } from "@/server/visit";

const HEADERS = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };

const isPrefetch = (headers: Headers) =>
  /prefetch|preview/.test(`${headers.get("sec-purpose")} ${headers.get("purpose")}`);

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) {
  const config = studioConfig();
  const slug = (await params).slug.join("/");
  const link = config && (await findActiveLink(slug));
  if (!link) return new NextResponse(null, { status: 307, headers: { ...HEADERS, Location: "/no-such-link" } });

  if (request.method === "GET" && !isPrefetch(request.headers)) {
    const visit = readVisit(request.headers, config.secret);
    after(() =>
      recordClick(link.id, visit).catch((error) => console.error("Could not record a link click", error)),
    );
  }
  return new NextResponse(null, { status: 302, headers: { ...HEADERS, Location: link.destination } });
}
