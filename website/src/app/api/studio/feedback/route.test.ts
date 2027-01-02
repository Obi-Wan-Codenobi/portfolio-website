import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VIDEOS } from "@/server/videos";

const TOKEN = "api-token-for-tests-that-is-long-enough";
const report = vi.fn();

vi.mock("@/server/feedback", () => ({ feedbackReport: report }));

async function get(query = "", headers: Record<string, string> = {}, env: Record<string, string> = {}) {
  vi.resetModules();
  vi.stubEnv("DATABASE_URL", "postgres://unused");
  vi.stubEnv("STUDIO_PASSWORD", "route-test-password");
  vi.stubEnv("STUDIO_SECRET", "r".repeat(32));
  vi.stubEnv("STUDIO_API_TOKEN", TOKEN);
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  const { GET } = await import("./route");
  return GET(new NextRequest(`http://localhost/api/studio/feedback${query}`, { headers }));
}

const authorized = { authorization: `Bearer ${TOKEN}` };

afterEach(() => {
  vi.unstubAllEnvs();
  report.mockReset();
});

describe("feedback API", () => {
  it("does not exist without a long enough token", async () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await get("", authorized, { STUDIO_API_TOKEN: "" })).status).toBe(404);
    expect((await get("", { authorization: "Bearer short" }, { STUDIO_API_TOKEN: "short" })).status).toBe(404);
    expect((await get("", authorized, { STUDIO_SECRET: "" })).status).toBe(404);
    complain.mockRestore();
    expect(report).not.toHaveBeenCalled();
  });

  it("refuses requests without the token", async () => {
    for (const headers of [{}, { authorization: "Bearer wrong" }, { authorization: TOKEN }] as Record<string, string>[]) {
      const response = await get("", headers);
      expect(response.status).toBe(401);
      expect(response.headers.get("www-authenticate")).toBe("Bearer");
      expect(response.headers.get("cache-control")).toBe("private, no-store");
    }
    expect(report).not.toHaveBeenCalled();
  });

  it("returns every video's feedback to the token holder", async () => {
    const body = { videos: [{ slug: "lake-nyos", title: "Lake Nyos (1986)", likes: { owner: true, guests: 3 }, comments: [] }] };
    report.mockResolvedValue(body);
    const response = await get("", authorized);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual(body);
    expect(report.mock.calls[0][0].map(({ slug }: { slug: string }) => slug)).toEqual(VIDEOS.map(({ slug }) => slug));
    expect(VIDEOS.length).toBeGreaterThan(3);
  });

  it("narrows to one video and a start time", async () => {
    report.mockResolvedValue({ videos: [] });
    await get("?video=lake-nyos&since=2026-12-30T10:00:00Z", authorized);
    expect(report.mock.calls[0][0].map(({ slug }: { slug: string }) => slug)).toEqual(["lake-nyos"]);
    expect(report.mock.calls[0][1]).toEqual({ video: "lake-nyos", since: new Date("2026-12-30T10:00:00Z") });

    await get("?video=no-such-video", authorized);
    expect(report.mock.calls[1][0]).toEqual([]);
  });

  it("rejects a bad since", async () => {
    const response = await get("?since=2026-12-30", authorized);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "since must be an ISO 8601 time with Z or an offset" });
  });
});
