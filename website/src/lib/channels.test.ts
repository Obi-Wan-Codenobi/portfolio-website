import { describe, expect, it } from "vitest";
import { CHANNELS, channelForPath, isOffAir, stepChannel } from "./channels";

describe("channels", () => {
  it("finds the channel for a page and the pages under it", () => {
    expect(channelForPath("/")?.name).toBe("Home");
    expect(channelForPath("/blog/some-post")?.name).toBe("Blog");
    expect(channelForPath("/blogger")).toBeNull();
  });

  it("wraps around at both ends of the dial", () => {
    expect(stepChannel(CHANNELS[0], -1)).toBe(CHANNELS[6]);
    expect(stepChannel(CHANNELS[6], 1)).toBe(CHANNELS[0]);
    expect(stepChannel(null, 1)).toBe(CHANNELS[0]);
  });

  it("takes the video feed and shared videos off the air, but not the rest of the studio", () => {
    expect(isOffAir(["studio", "videos"])).toBe(true);
    expect(isOffAir(["v", "some-token"])).toBe(true);
    expect(isOffAir(["studio", "links"])).toBe(false);
    expect(isOffAir(["videos"])).toBe(false);
  });
});
