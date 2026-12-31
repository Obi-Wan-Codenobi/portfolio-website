import { existsSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { findMediaFile, VIDEO_DIR, VIDEOS } from "./videos";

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
