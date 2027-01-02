import { open, stat, type FileHandle } from "node:fs/promises";
import path from "node:path";
import { parseByteRange } from "@/lib/byte-range";

function video(slug: string, title: string, seconds: number, campaign = "scary-history") {
  return { slug, title, seconds, campaign, file: `${slug}.mp4`, poster: `${slug}.jpg` };
}

export const VIDEOS = [
  video("dancing-plague", "The Dancing Plague (1518)", 67.6),
  video("dyatlov-pass", "Dyatlov Pass (1959)", 79.6),
  video("lake-nyos", "Lake Nyos (1986)", 66.8),
  video("centralia", "Centralia (1962)", 73.6),
  video("molasses-flood", "The Molasses Flood (1919)", 79.7),
  video("tunguska", "Tunguska (1908)", 71.1),
  video("halifax-explosion", "The Halifax Explosion (1917)", 86.0),
  video("year-without-summer", "The Year Without a Summer (1816)", 76.0),
  video("radium-girls", "The Radium Girls (1917)", 78.0),
  video("roanoke", "Roanoke Colony (1587)", 74.7),
  video("great-smog", "The Great Smog (1952)", 72.8),
  video("johnstown-flood", "The Johnstown Flood (1889)", 80.1),
  video("mary-celeste", "The Mary Celeste (1872)", 79.5),
  video("lake-peigneur", "Lake Peigneur (1980)", 70.3),
  video("tri-state-tornado", "The Tri-State Tornado (1925)", 78.1),
  video("krakatoa", "Krakatoa (1883)", 76.5),
  video("black-sunday", "Black Sunday (1935)", 75.6),
  video("peshtigo-fire", "The Peshtigo Fire (1871)", 77.6),
  video("galveston-hurricane", "The Galveston Hurricane (1900)", 89.3),
  video("flannan-isles", "The Flannan Isles (1900)", 75.1),
  video("st-francis-dam", "The St. Francis Dam (1928)", 82.5),
  video("carrington-event", "The Carrington Event (1859)", 79.0),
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

const CHUNK_BYTES = 64 * 1024;

export function fileStream(file: string, start: number, end: number): ReadableStream<Uint8Array> {
  let handle: FileHandle | undefined;
  let position = start;
  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    await handle?.close().catch(() => {});
  };
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        handle ??= await open(file);
        if (closed) return void (await handle.close().catch(() => {}));
        const length = Math.min(CHUNK_BYTES, end - position + 1);
        const { bytesRead, buffer } =
          length > 0 ? await handle.read(new Uint8Array(length), 0, length, position) : { bytesRead: 0, buffer: null };
        if (closed) return;
        if (bytesRead === 0 || !buffer) {
          await close();
          return controller.close();
        }
        position += bytesRead;
        controller.enqueue(buffer.subarray(0, bytesRead));
      } catch (error) {
        if (closed) return;
        await close();
        controller.error(error);
      }
    },
    cancel: close,
  });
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
  const body = fileStream(media.path, start, end);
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
