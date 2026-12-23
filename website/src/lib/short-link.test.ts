import { describe, expect, it } from "vitest";
import { cleanSlug, parseDestination, suggestSlug } from "./short-link";

describe("parseDestination", () => {
  it.each([
    ["github.com/a/b", "https://github.com/a/b"],
    ["localhost:3000/x", "https://localhost:3000/x"],
    ["example.com:8080/x", "https://example.com:8080/x"],
    [" http://example.com/a?b=c#d ", "http://example.com/a?b=c#d"],
  ])("accepts %s", (input, expected) => expect(parseDestination(input)).toBe(expected));

  it.each(["", "hello", "javascript:alert(1)", "data:text/html,x", "ftp://example.com", "https://user:pw@example.com"])(
    "refuses %s",
    (input) => expect(parseDestination(input)).toBeNull(),
  );
});

describe("slugs", () => {
  it.each([
    ["https://www.github.com/Obi/repo/", "github.com/Obi/repo"],
    ["https://example.com/a%20b/c?token=secret#x", "example.com/a-b/c"],
    ["https://example.com/%E0%A4%A", "example.com/E0-A4-A"],
    ["https://example.com/", "example.com"],
  ])("turns %s into %s", (input, expected) => expect(suggestSlug(input)).toBe(expected));

  it("drops traversal, repeated slashes and trailing punctuation", () => {
    expect(cleanSlug("/../a//b/./c-/")).toBe("a/b/c");
    expect(cleanSlug("  ")).toBe("");
    expect(cleanSlug("a".repeat(500))).toHaveLength(120);
  });
});
