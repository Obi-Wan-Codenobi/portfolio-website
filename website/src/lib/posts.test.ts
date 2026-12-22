import { describe, expect, it } from "vitest";
import { formatDate, getPosts, parsePost } from "./posts";

describe("posts", () => {
  it("reads the front matter and body", () => {
    const post = parsePost("hi", "---\ntitle: Hi\ndate: 2025-10-04\nsummary: Short\n---\n\nBody\n");
    expect(post).toEqual({ slug: "hi", title: "Hi", date: "2025-10-04", summary: "Short", body: "Body" });
  });

  it("names the post when a required field is missing", () => {
    expect(() => parsePost("hi", "---\ntitle: Hi\n---\nBody")).toThrow('Post "hi"');
  });

  it("loads every published post, newest first", () => {
    const dates = getPosts().map(({ date }) => date);
    expect(dates.length).toBeGreaterThan(0);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("formats the date without shifting it across time zones", () => {
    expect(formatDate("2025-10-04")).toBe("October 4, 2025");
  });
});
