import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { findMediaFile, serveMedia, VIDEO_DIR, VIDEOS } from "./videos";

it("serves only the listed videos and posters", () => {
  expect(findMediaFile("lake-nyos.mp4")).toEqual({ path: path.join(VIDEO_DIR, "lake-nyos.mp4"), type: "video/mp4" });
  expect(findMediaFile("lake-nyos.jpg")).toEqual({ path: path.join(VIDEO_DIR, "lake-nyos.jpg"), type: "image/jpeg" });
  for (const file of ["lake-nyos", "other.mp4", "../lake-nyos.mp4", "..%2Fsession.ts", "/etc/passwd", "LAKE-NYOS.MP4", ""]) {
    expect(findMediaFile(file)).toBeNull();
  }
});

it("has a file and poster on disk for every listed video", () => {
  for (const { file, poster } of VIDEOS) {
    expect(existsSync(path.join(VIDEO_DIR, file))).toBe(true);
    expect(existsSync(path.join(VIDEO_DIR, poster))).toBe(true);
  }
});

it("stops reading and closes the file when a viewer cancels mid-stream", async () => {
  const failures: unknown[] = [];
  const record = (error: unknown) => failures.push(error);
  process.on("uncaughtException", record);
  process.on("unhandledRejection", record);
  try {
    const response = await serveMedia("lake-nyos.mp4", "bytes=0-");
    expect(response.status).toBe(206);
    const viewerLeft = new AbortController();
    let received = 0;
    const slowViewer = new WritableStream<Uint8Array>({
      write: (chunk) => {
        received += chunk.byteLength;
        return new Promise((resolve) => setTimeout(resolve, 5));
      },
    });
    const piping = response.body!.pipeTo(slowViewer, { signal: viewerLeft.signal }).catch(() => {});
    setTimeout(() => viewerLeft.abort(), 20);
    await piping;
    expect(received).toBeGreaterThan(0);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(failures).toEqual([]);

    const whole = await serveMedia("lake-nyos.mp4", "bytes=100-199");
    expect((await whole.arrayBuffer()).byteLength).toBe(100);
  } finally {
    process.off("uncaughtException", record);
    process.off("unhandledRejection", record);
  }
});

it("serves a whole file in order, chunk by chunk", async () => {
  const file = path.join(VIDEO_DIR, "lake-nyos.mp4");
  const served = new Uint8Array(await (await serveMedia("lake-nyos.mp4", null)).arrayBuffer());
  expect(Buffer.compare(Buffer.from(served), readFileSync(file))).toBe(0);
});
