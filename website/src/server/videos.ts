import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { parseByteRange } from "@/lib/byte-range";

function video(slug: string, title: string, seconds: number, campaign = "scary-history") {
  return { slug, title, seconds, campaign, file: `${slug}.mp4`, poster: `${slug}.jpg` };
}

export const VIDEOS = [
  video("dancing-plague", "The Dancing Plague (1518)", 28.2),
  video("dyatlov-pass", "Dyatlov Pass (1959)", 28.6),
  video("lake-nyos", "Lake Nyos (1986)", 28.8),
] as const;

export type Video = (typeof VIDEOS)[number];

export const findVideo = (slug: unknown): Video | null => VIDEOS.find((entry) => entry.slug === slug) ?? null;

export const VIDEO_DIR = path.join(process.cwd(), "media", "videos");

const TYPES = { ".mp4": "video/mp4", ".jpg": "image/jpeg" } as const;

export const mediaUrl = (file: string) => `/studio/videos/${file}`;

export function findMediaFile(file: string): { path: string; type: string } | null {
  const known = VIDEOS.some((entry) => entry.file === file || entry.poster === file);
  if (!known) return null;
  return { path: path.join(VIDEO_DIR, file), type: TYPES[path.extname(file) as keyof typeof TYPES] };
}

type ServeOptions = { cache?: string; download?: boolean };

export async function serveMedia(
  file: string,
  rangeHeader: string | null,
  { cache = "private, max-age=3600", download = false }: ServeOptions = {},
): Promise<Response> {
  const media = findMediaFile(file);
  if (!media) return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  const headers = {
    "Cache-Control": cache,
    "X-Robots-Tag": "noindex",
    "Accept-Ranges": "bytes",
    ...(download && { "Content-Disposition": `attachment; filename="${file}"` }),
  };

  const { size } = await stat(media.path);
  const range = parseByteRange(rangeHeader, size);
  if (range === "unsatisfiable") {
    return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
  }

  const { start, end } = range ?? { start: 0, end: size - 1 };
  const body = Readable.toWeb(createReadStream(media.path, { start, end })) as ReadableStream;
  return new Response(body, {
    status: range ? 206 : 200,
    headers: {
      ...headers,
      "Content-Type": media.type,
      "Content-Length": String(end - start + 1),
      ...(range && { "Content-Range": `bytes ${start}-${end}/${size}` }),
    },
  });
}
