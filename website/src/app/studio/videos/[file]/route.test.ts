import { statSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createSession } from "@/server/session";

const keys = { password: "route-test-password", secret: "r".repeat(32) };
let token: string | undefined;

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === "studio" && token ? { value: token } : undefined) }),
}));

const size = statSync(path.join(process.cwd(), "media", "videos", "lake-nyos.mp4")).size;

async function get(file: string, headers: Record<string, string> = {}) {
  const { GET } = await import("./route");
  return GET(new NextRequest(`http://localhost/studio/videos/${file}`, { headers }), {
    params: Promise.resolve({ file }),
  });
}

beforeAll(() => {
  vi.stubEnv("DATABASE_URL", "postgres://unused");
  vi.stubEnv("STUDIO_PASSWORD", keys.password);
  vi.stubEnv("STUDIO_SECRET", keys.secret);
});

describe("studio video files", () => {
  it("are refused without a valid session", async () => {
    token = undefined;
    expect((await get("lake-nyos.mp4")).status).toBe(401);
    token = createSession({ ...keys, secret: "x".repeat(32) });
    const forged = await get("lake-nyos.mp4");
    expect(forged.status).toBe(401);
    expect(forged.headers.get("cache-control")).toBe("private, no-store");
  });

  it("are served whole to the owner", async () => {
    token = createSession(keys);
    const response = await get("lake-nyos.mp4");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("video/mp4");
    expect(response.headers.get("content-length")).toBe(String(size));
    expect(response.headers.get("accept-ranges")).toBe("bytes");
    expect(response.headers.get("cache-control")).toMatch(/^private/);
    expect((await response.arrayBuffer()).byteLength).toBe(size);
  });

  it("are served in byte ranges, as Safari asks for them", async () => {
    token = createSession(keys);
    const response = await get("lake-nyos.mp4", { range: "bytes=0-1" });
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe(`bytes 0-1/${size}`);
    expect(response.headers.get("content-length")).toBe("2");
    expect(new Uint8Array(await response.arrayBuffer())).toHaveLength(2);

    const tail = await get("lake-nyos.mp4", { range: `bytes=${size - 10}-` });
    expect(tail.headers.get("content-range")).toBe(`bytes ${size - 10}-${size - 1}/${size}`);
    expect((await tail.arrayBuffer()).byteLength).toBe(10);

    const past = await get("lake-nyos.mp4", { range: `bytes=${size}-` });
    expect(past.status).toBe(416);
    expect(past.headers.get("content-range")).toBe(`bytes */${size}`);
  });

  it("serve posters, and nothing that is not listed", async () => {
    token = createSession(keys);
    const poster = await get("lake-nyos.jpg");
    expect(poster.status).toBe(200);
    expect(poster.headers.get("content-type")).toBe("image/jpeg");
    await poster.arrayBuffer();
    for (const file of ["unknown.mp4", "..%2F..%2Fpackage.json", "lake-nyos"]) {
      expect((await get(file)).status).toBe(404);
    }
  });

  it("download as an attachment when asked", async () => {
    token = createSession(keys);
    const { GET } = await import("./route");
    const response = await GET(new NextRequest("http://localhost/studio/videos/lake-nyos.mp4?download=1"), {
      params: Promise.resolve({ file: "lake-nyos.mp4" }),
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toBe('attachment; filename="lake-nyos.mp4"');
    await response.arrayBuffer();
    const inline = await get("lake-nyos.mp4");
    expect(inline.headers.get("content-disposition")).toBeNull();
    await inline.arrayBuffer();
  });
});
