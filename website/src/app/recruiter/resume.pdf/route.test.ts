import { expect, it } from "vitest";
import { GET } from "./route";

it("serves the resume as a PDF", async () => {
  const response = await GET();
  expect(response.headers.get("content-type")).toBe("application/pdf");
  expect(response.headers.get("content-disposition")).toContain(".pdf");
  const bytes = new Uint8Array(await response.arrayBuffer());
  expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  expect(bytes.length).toBeGreaterThan(1000);
}, 30_000);
