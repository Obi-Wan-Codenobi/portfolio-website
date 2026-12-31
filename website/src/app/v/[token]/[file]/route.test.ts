import { statSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it, vi } from "vitest";

const VALID = "v".repeat(43);
const findShare = vi.fn(async (token: string) => (token === VALID ? { id: "1", video: "lake-nyos" } : null));

vi.mock("@/server/feedback", () => ({ findShare }));

const size = statSync(path.join(process.cwd(), "media", "videos", "lake-nyos.mp4")).size;

async function get(token: string, file: string, headers: Record<string, string> = {}) {
  const { GET } = await import("./route");
  return GET(new NextRequest(`http://localhost/v/${token}/${file}`, { headers }), {
    params: Promise.resolve({ token, file }),
  });
}

beforeAll(() => {
  vi.stubEnv("DATABASE_URL", "postgres://unused");
  vi.stubEnv("STUDIO_PASSWORD", "route-test-password");
  vi.stubEnv("STUDIO_SECRET", "r".repeat(32));
});

describe("shared video files", () => {
  it("stream the shared video in ranges without being cached", async () => {
    const response = await get(VALID, "lake-nyos.mp4", { range: "bytes=0-9" });
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe(`bytes 0-9/${size}`);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
    expect(response.headers.get("content-disposition")).toBeNull();
    expect((await response.arrayBuffer()).byteLength).toBe(10);

    const poster = await get(VALID, "lake-nyos.jpg");
    expect(poster.status).toBe(200);
    await poster.arrayBuffer();
  });

  it("serve nothing for another video, an unknown token or a malformed one", async () => {
    findShare.mockClear();
    for (const [token, file] of [
      [VALID, "dyatlov-pass.mp4"],
      [VALID, "../lake-nyos.mp4"],
      ["w".repeat(43), "lake-nyos.mp4"],
    ]) {
      const response = await get(token, file);
      expect(response.status).toBe(404);
      expect(response.headers.get("cache-control")).toBe("private, no-store");
    }
    expect((await get("not-a-token", "lake-nyos.mp4")).status).toBe(404);
    expect(findShare).toHaveBeenCalledTimes(3);
  });
});
